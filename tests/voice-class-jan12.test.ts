import assert from 'node:assert/strict'
import test from 'node:test'

import { getEventBySlug, type EventLetter } from '../src/lib/events'
import { buildLetterConfirmation } from '../src/lib/event-confirmation-email'
import { isLetterDue, letterAudience, type LetterFlags, type LetterRecipient } from '../src/lib/letter-schedule'

// 12 Jan 2027 class (Illy 2 Dec 2026): same page and same letters as the 1 Dec class, new date only.
const dec = getEventBySlug('make-ai-sound-exactly-like-you')!
const jan = getEventBySlug('make-ai-sound-exactly-like-you-january-12')!
const L = (e: typeof jan, key: string): EventLetter => e.letterSchedule!.find((l) => l.key === key)!
const flags = (event: string[] = [], person: Record<string, string[]> = {}): LetterFlags => ({
  event: new Set(event),
  person: new Map(Object.entries(person).map(([k, v]) => [k, new Set(v)])),
})
const p = (email: string, registeredAt: string, extra: Partial<LetterRecipient> = {}): LetterRecipient => ({
  attendeeName: 'Ann Lee', attendeeEmail: email, registeredAt, attended: null, acquisitionRef: 'email', ...extra,
})

test('12 Jan class exists with its own Zoom, calendar block and Voice Studio page', () => {
  assert.equal(jan.status, 'live')
  assert.ok(jan.voiceStudioLayout)
  assert.equal(jan.calendarEvent?.startIso, '2027-01-12T20:00:00+08:00')
  assert.equal(jan.calendarEvent?.googleCalendarEventId, 'i788qgbrrjf6cq4jt6aq4vep6k')
  assert.equal(jan.calendarEvent?.disableDefaultReminders, true)
  assert.match(jan.zoomLink!, /83332141656/)
  assert.notEqual(jan.zoomLink, dec.zoomLink)
  assert.ok(!/December|1 Dec/.test(JSON.stringify({ ...jan, letterSchedule: undefined })), 'page still says December')
})

test('same letter set as 1 Dec (personal letter added for 12 Jan, Illy 4 Dec), same words except date/today', () => {
  assert.deepEqual(
    jan.letterSchedule!.map((l) => l.key),
    ['e2-setup', 'e2-setup-late', 'e3-tomorrow', 'e4-one-hour', 'e5-we-started', 'a1-came', 'a1-missed', 'a2-story', 'a2-letter', 'a3-early-access'],
  )
  for (const key of ['e2-setup', 'e2-setup-late', 'e3-tomorrow', 'e4-one-hour', 'e5-we-started', 'a2-story', 'a2-letter']) {
    assert.equal(L(jan, key).body, L(dec, key).body, `${key} body changed`)
    assert.equal(L(jan, key).subject, L(dec, key).subject, `${key} subject changed`)
  }
  assert.equal(L(jan, 'a1-came').body, L(dec, 'a1-came').body.replace('tonight', 'today'))
  assert.equal(L(jan, 'a1-missed').body, L(dec, 'a1-missed').body.replace('tonight', 'today'))
  for (const l of jan.letterSchedule!) {
    assert.ok(!/December|tonight|voice-recording"|voice-share"/.test(JSON.stringify(l)), `${l.key} points at 1 Dec`)
    assert.ok(!/[—]/.test(l.body + l.subject), `${l.key} em dash`)
  }
})

test('12 Jan send times (Bali) and the one-hour email never lands after the start', () => {
  assert.equal(L(jan, 'e2-setup').sendAtIso, '2027-01-08T17:00:00+08:00')
  assert.equal(L(jan, 'e3-tomorrow').sendAtIso, '2027-01-11T16:00:00+08:00')
  assert.equal(L(jan, 'e4-one-hour').sendAtIso, '2027-01-12T19:00:00+08:00')
  assert.equal(L(jan, 'e5-we-started').sendAtIso, '2027-01-12T20:05:00+08:00')
  assert.equal(isLetterDue(L(jan, 'e4-one-hour'), new Date('2027-01-12T19:50:00+08:00')), false)
  assert.equal(isLetterDue(L(jan, 'e2-setup-late'), new Date('2027-01-12T17:50:00+08:00')), true)
  assert.equal(isLetterDue(L(jan, 'e2-setup-late'), new Date('2027-01-12T18:10:00+08:00')), false)
  // 1 Dec letters are all past, never due again in January
  for (const l of dec.letterSchedule!) assert.equal(isLetterDue(l, new Date('2027-01-12T20:05:00+08:00')), false, l.key)
})

test('a3 early-access for 12 Jan is held until Illy sets a3_jan_approved', () => {
  const a3 = L(jan, 'a3-early-access')
  const r = [p('a@x.com', '2027-01-05T00:00:00Z')]
  assert.equal(letterAudience(a3, r, flags(['after_class_ready'])).length, 0)
  assert.equal(letterAudience(a3, r, flags(['after_class_ready', 'a3_jan_approved'])).length, 1)
  assert.equal(letterAudience(a3, r, flags(['after_class_ready', 'a3_jan_approved'], { 'a@x.com': ['applied'] })).length, 0)
})

test('confirmation says Tuesday 12 Jan and carries the 12 Jan Zoom link', () => {
  const c = buildLetterConfirmation(jan.emailConfig!.letterConfirmation!, 'Ann Lee', jan.zoomLink)
  const text = jan.emailConfig!.letterConfirmation!.subject + c.text
  assert.match(text, /Tuesday 12 Jan/)
  assert.match(text, /83332141656/)
  assert.ok(!/1 Dec|88020677190/.test(text))
})

test('simple address /events/make-ai-sound-exactly-like-you shows the 12 Jan class; data slugs stay apart', async () => {
  const { getEventForPagePath, eventPagePath } = await import('../src/lib/events')
  assert.equal(getEventForPagePath('make-ai-sound-exactly-like-you')?.slug, 'make-ai-sound-exactly-like-you-january-12')
  assert.equal(eventPagePath(jan), 'make-ai-sound-exactly-like-you')
  // the long address still finds the 12 Jan class (the page then forwards to the simple one)
  assert.equal(getEventForPagePath('make-ai-sound-exactly-like-you-january-12')?.slug, jan.slug)
  // letters, flags and registrations still key on the data slug: 1 Dec untouched
  assert.equal(getEventBySlug('make-ai-sound-exactly-like-you')?.calendarEvent?.startIso, '2026-12-01T20:00:00+08:00')
  assert.notEqual(jan.slug, dec.slug)
  // only one event may claim an address
  const { events } = await import('../src/lib/events')
  // (a second room of the same class shares its page on purpose)
  const claimed = events.filter((e) => !e.roomOf).map((e) => e.publicPath).filter(Boolean)
  assert.equal(new Set(claimed).size, claimed.length)
  for (const p of claimed) assert.ok(!events.some((e) => e.slug === p && e.publicPath === undefined && e.status === 'live' && !e.calendarEvent?.startIso.startsWith('2026-12-01')), `${p} also a live data slug`)
})
