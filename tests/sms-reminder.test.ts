import assert from 'node:assert/strict'
import test from 'node:test'

import { getEventBySlug, type EventDefinition } from '../src/lib/events'
import {
  buildSmsReminderBody,
  formatSmsWhen,
  getDayBeforeSendAt,
  getDueSmsReminderKinds,
  runSmsReminders,
  type RunSmsRemindersDeps,
  type SmsReminderKind,
} from '../src/lib/sms-reminder'

const SLUG = 'make-ai-sound-exactly-like-you-january-12'
const START = '2027-01-12T20:00:00+08:00' // 7 AM New York, 4 AM Los Angeles

function jan12(): EventDefinition {
  const event = getEventBySlug(SLUG)
  assert.ok(event, 'the 12 Jan class exists')
  assert.equal(event.calendarEvent?.startIso, START)
  return event
}

test('the four texts are the copy Illy approved on 9 Dec, word for word', () => {
  const event = jan12()
  assert.equal(
    buildSmsReminderBody({ kind: 'confirmation', event, attendeeName: 'Sunny Rivera' }),
    "Masterminds HQ: Hi Sunny, you're in for Make AI Sound Exactly Like You on Tue 12 Jan at 7 AM ET. Your Zoom link is in your email. Reply STOP to opt out, HELP for help.",
  )
  assert.equal(
    buildSmsReminderBody({ kind: 'day_before', event, attendeeName: 'Sunny' }),
    'Masterminds HQ: Reminder, Make AI Sound Exactly Like You is tomorrow at 7 AM ET. Do the 5-minute setup from our email first, on your laptop. Details: workshop.mastermindshq.business/events/make-ai-sound-exactly-like-you. Reply STOP to opt out.',
  )
  assert.equal(
    buildSmsReminderBody({ kind: 't15m', event, attendeeName: 'Sunny' }),
    'Masterminds HQ: We start in 15 minutes. Your Zoom link is in your email. Reply STOP to opt out.',
  )
  assert.equal(
    buildSmsReminderBody({ kind: 'started', event, attendeeName: 'Sunny' }),
    "Masterminds HQ: We just started and we're getting into it. Jump in now, your Zoom link is in your email. Reply STOP to opt out.",
  )
})

test('every text names the sender, has STOP, no em dash and no sales line', () => {
  const event = jan12()
  for (const kind of ['confirmation', 'day_before', 't15m', 'started'] as SmsReminderKind[]) {
    const body = buildSmsReminderBody({ kind, event, attendeeName: '' })
    assert.ok(body.startsWith('Masterminds HQ: '), kind)
    assert.match(body, /Reply STOP to opt out/, kind)
    assert.doesNotMatch(body, /—/, kind)
    assert.doesNotMatch(body, /apply|offer|price|\$|discount|spots? left/i, kind)
    assert.ok(body.length <= 306, `${kind} fits in two text segments`)
  }
  assert.match(buildSmsReminderBody({ kind: 'confirmation', event, attendeeName: '' }), /^Masterminds HQ: Hi, you're in/)
})

test('a class without a setup note keeps the plain day-before text', () => {
  const event = { ...jan12(), smsDayBeforeNote: undefined }
  assert.equal(
    buildSmsReminderBody({ kind: 'day_before', event, attendeeName: '' }),
    'Masterminds HQ: Reminder, Make AI Sound Exactly Like You is tomorrow at 7 AM ET. Details: workshop.mastermindshq.business/events/make-ai-sound-exactly-like-you. Reply STOP to opt out.',
  )
})

test('times are said in New York time', () => {
  assert.equal(formatSmsWhen(START), 'Tue 12 Jan at 7 AM ET')
  assert.equal(formatSmsWhen('2027-07-14T20:30:00+08:00'), 'Wed 14 Jul at 8:30 AM ET')
})

test('day-before text goes at 12:00 New York time the day before', () => {
  assert.equal(getDayBeforeSendAt(START).toISOString(), '2027-01-11T17:00:00.000Z')
  // Summer time: noon EDT is 16:00 UTC.
  assert.equal(getDayBeforeSendAt('2027-07-14T20:00:00+08:00').toISOString(), '2027-07-13T16:00:00.000Z')
})

test('each text is due only in its own window', () => {
  const at = (iso: string) => getDueSmsReminderKinds(START, new Date(iso))
  assert.deepEqual(at('2026-12-20T00:00:00Z'), ['confirmation'])
  assert.deepEqual(at('2027-01-11T17:00:00Z'), ['confirmation', 'day_before'])
  assert.deepEqual(at('2027-01-11T19:59:00Z'), ['confirmation', 'day_before'])
  assert.deepEqual(at('2027-01-11T20:00:00Z'), ['confirmation'])
  // 40 minutes before: too late for a confirmation, too early for the 15-minute text.
  assert.deepEqual(at('2027-01-12T11:20:00Z'), [])
  assert.deepEqual(at('2027-01-12T11:45:00Z'), ['t15m'])
  assert.deepEqual(at('2027-01-12T12:00:00Z'), [])
  assert.deepEqual(at('2027-01-12T12:05:00Z'), ['started'])
  assert.deepEqual(at('2027-01-12T12:19:59Z'), ['started'])
  assert.deepEqual(at('2027-01-12T12:20:00Z'), [])
})

function fakeDeps(recipients: Awaited<ReturnType<RunSmsRemindersDeps['listRecipients']>>) {
  const claimed = new Set<string>()
  const sent: Array<{ to: string; body: string }> = []
  const failed: string[] = []
  const deps: RunSmsRemindersDeps = {
    listRecipients: async () => recipients,
    claimSend: async ({ eventSlug, phone, kind }) => {
      const key = `${eventSlug}|${phone}|${kind}`
      if (claimed.has(key)) return false
      claimed.add(key)
      return true
    },
    sendSms: async (input) => {
      if (input.to === '+15550000000') throw new Error('Twilio 400 (21610): unsubscribed')
      sent.push(input)
      return { sid: `SM${sent.length}` }
    },
    markSent: async () => {},
    markFailed: async ({ phone, kind }) => {
      failed.push(`${phone}|${kind}`)
    },
  }
  return { deps, sent, failed }
}

const RECIPIENT = { attendeeName: 'Sunny', attendeeEmail: 'sunny@example.com', phone: '+12125550101', consentedAt: '2026-12-09T00:00:00Z' }

test('a text never goes twice to the same number, even across runs or duplicate consents', async () => {
  const event = jan12()
  const { deps, sent } = fakeDeps([RECIPIENT, { ...RECIPIENT, attendeeEmail: 'other@example.com' }])
  const now = new Date('2027-01-12T11:50:00Z')
  await runSmsReminders({ now, dryRun: false, events: [event] }, deps)
  const second = await runSmsReminders({ now: new Date('2027-01-12T11:55:00Z'), dryRun: false, events: [event] }, deps)
  assert.equal(sent.length, 1)
  assert.match(sent[0].body, /We start in 15 minutes/)
  assert.equal(second.results[0].skippedCount, 1)
})

test('dry run sends nothing and claims nothing', async () => {
  const event = jan12()
  const { deps, sent } = fakeDeps([RECIPIENT])
  const run = await runSmsReminders({ now: new Date('2027-01-11T17:05:00Z'), dryRun: true, events: [event] }, deps)
  assert.equal(sent.length, 0)
  assert.deepEqual(run.results.map((r) => [r.kind, r.sentCount]), [['confirmation', 1], ['day_before', 1]])
})

test('a failed send is recorded once and never retried', async () => {
  const event = jan12()
  const stopped = { ...RECIPIENT, phone: '+15550000000' }
  const { deps, sent, failed } = fakeDeps([stopped, RECIPIENT])
  const first = await runSmsReminders({ now: new Date('2027-01-12T12:06:00Z'), dryRun: false, events: [event] }, deps)
  await runSmsReminders({ now: new Date('2027-01-12T12:11:00Z'), dryRun: false, events: [event] }, deps)
  assert.equal(sent.length, 1)
  assert.deepEqual(failed, ['+15550000000|started'])
  assert.equal(first.results[0].errors.length, 1)
  assert.doesNotMatch(first.results[0].errors[0], /5550000000/, 'errors never show the full number')
})

test('a consent given after the class started earns no text', async () => {
  const event = jan12()
  const late = { ...RECIPIENT, consentedAt: '2027-01-12T12:03:00Z' }
  const { deps, sent } = fakeDeps([late])
  await runSmsReminders({ now: new Date('2027-01-12T12:06:00Z'), dryRun: false, events: [event] }, deps)
  assert.equal(sent.length, 0)
})
