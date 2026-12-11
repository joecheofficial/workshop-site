import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { eventPagePath, getEventBySlug, getEventForPagePath, isQualifyPagePath } from '@/lib/events'
import { buildEventCheckoutRequestBody } from '@/lib/event-registration-flow'
import { QUALIFY_QUESTIONS, isScreenedOut, parseQualifyAnswers } from '@/lib/event-qualify'
import { buildQualifyRow } from '@/lib/event-qualify-db'

const JAN12 = 'make-ai-sound-exactly-like-you-january-12'
const route = readFileSync('src/app/api/events/checkout-session/route.ts', 'utf8')
const page = readFileSync('src/app/events/[slug]/page.tsx', 'utf8')
const form = readFileSync('src/components/events/EventRegistrationSection.tsx', 'utf8')

test('the ads address serves the 12 Jan class, the normal address is unchanged', () => {
  const ads = getEventForPagePath('voice-class')
  assert.equal(ads?.slug, JAN12)
  assert.equal(isQualifyPagePath(ads!, 'voice-class'), true)
  assert.equal(getEventForPagePath('make-ai-sound-exactly-like-you')?.slug, JAN12)
  assert.equal(isQualifyPagePath(ads!, 'make-ai-sound-exactly-like-you'), false)
  assert.equal(eventPagePath(getEventBySlug(JAN12)!), 'make-ai-sound-exactly-like-you')
})

test('only the ads address is kept out of search and never forwarded', () => {
  assert.match(page, /isQualifyPagePath\(event, slug\) \? \{ robots: \{ index: false/)
  assert.match(page, /if \(!qualify && eventPagePath\(event\) !== slug\)/)
})

test('all three answers are required and must be known options', () => {
  const ok = { role: 'owner_solo', revenue: '1k_5k', invest: 'maybe' }
  assert.deepEqual(parseQualifyAnswers(ok), ok)
  assert.equal(parseQualifyAnswers({ role: 'owner_solo', revenue: '1k_5k' }), null)
  assert.equal(parseQualifyAnswers({ ...ok, invest: 'sure' }), null)
  assert.equal(parseQualifyAnswers(undefined), null)
  assert.equal(parseQualifyAnswers('yes'), null)
  assert.deepEqual(QUALIFY_QUESTIONS.map((q) => q.id), ['role', 'revenue', 'invest'])
})

test('only a no to investing is screened out (the mentor rule)', () => {
  assert.equal(isScreenedOut({ role: 'no_business', revenue: 'none', invest: 'maybe' }), false)
  assert.equal(isScreenedOut({ role: 'owner_team', revenue: '20k_plus', invest: 'yes' }), false)
  assert.equal(isScreenedOut({ role: 'owner_team', revenue: '20k_plus', invest: 'no' }), true)
})

test('the saved row keeps the answers and the qualified flag', () => {
  const row = buildQualifyRow({
    eventSlug: JAN12,
    attendeeName: ' Ana ',
    attendeeEmail: ' Ana@Example.com ',
    whatsappNumber: '+1 555 0100',
    answers: { role: 'owner_solo', revenue: '5k_20k', invest: 'no' },
    acquisitionRef: 'META-ICP1',
    pagePath: '/events/voice-class',
  })
  assert.equal(row.attendee_email, 'ana@example.com')
  assert.equal(row.attendee_name, 'Ana')
  assert.equal(row.qualified, false)
  assert.equal(row.invest, 'no')
  assert.equal(row.acquisition_ref, 'meta-icp1')
})

test('the browser sends the answers only when asked to', () => {
  const base = { slug: JAN12, attendeeName: 'A', attendeeEmail: 'a@b.co' }
  assert.equal('qualify' in buildEventCheckoutRequestBody(base), false)
  const body = buildEventCheckoutRequestBody({ ...base, qualify: { role: 'owner_solo', revenue: 'none', invest: 'yes' } })
  assert.deepEqual(body.qualify, { role: 'owner_solo', revenue: 'none', invest: 'yes' })
})

test('the API checks the answers on the server and screens out before any seat or email', () => {
  const qualifyAt = route.indexOf('parseQualifyAnswers(body.qualify)')
  const screenAt = route.indexOf('return NextResponse.json({ screenedOut: true })')
  const seatAt = route.indexOf('claimEventSeat(event, attendeeEmail)')
  const saveAt = route.indexOf('saveRegistration(registrationInput)')
  assert.ok(qualifyAt > 0 && screenAt > qualifyAt)
  assert.ok(seatAt > screenAt && saveAt > screenAt)
  assert.match(route, /acquisitionRoute === `\/events\/\$\{event\.qualifyPath\}`/)
})

test('a screened-out person never fires the Meta sign-up event', () => {
  const screenAt = form.indexOf('if (payload.screenedOut)')
  const pixelAt = form.indexOf("trackMeta('CompleteRegistration'")
  assert.ok(screenAt > 0 && pixelAt > screenAt)
})
