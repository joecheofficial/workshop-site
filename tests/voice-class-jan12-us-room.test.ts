import assert from 'node:assert/strict'
import test from 'node:test'

import { eventPagePath, getClassRooms, getEventBySlug, getEventForPagePath } from '../src/lib/events'
import { pickRoom, toClassRoom } from '../src/lib/class-rooms'
import { buildLetterConfirmation } from '../src/lib/event-confirmation-email'
import { formatSmsWhen } from '../src/lib/sms-reminder'

// Room 2 of the 12 Jan class (Joe 22 Dec 2026).
const one = getEventBySlug('make-ai-sound-exactly-like-you-january-12')!
const two = getEventBySlug('make-ai-sound-exactly-like-you-january-12-us')!
const H = 3600e3

test('room 2 is Wed 13 Jan 8 AM Bali = Tue 12 Jan 7 PM New York, and room 1 did not move', () => {
  assert.equal(two.calendarEvent!.startIso, '2027-01-13T08:00:00+08:00')
  assert.equal(two.calendarEvent!.endIso, '2027-01-13T10:00:00+08:00')
  assert.equal(formatSmsWhen(two.calendarEvent!.startIso), 'Tue 12 Jan at 7 PM ET')
  assert.equal(one.calendarEvent!.startIso, '2027-01-12T20:00:00+08:00')
})

test('room 2 has its own Zoom and calendar entry', () => {
  assert.match(two.zoomLink!, /87523928659/)
  assert.notEqual(two.calendarEvent!.googleCalendarEventId, one.calendarEvent!.googleCalendarEventId)
  assert.ok(!JSON.stringify(two).includes('83332141656'), 'room 1 Zoom leaked into room 2')
})

test('both rooms share one page; the bare address still belongs to room 1', () => {
  assert.equal(eventPagePath(two), eventPagePath(one))
  assert.equal(two.qualifyPath, one.qualifyPath)
  assert.equal(getEventForPagePath('make-ai-sound-exactly-like-you')?.slug, one.slug)
  assert.equal(getEventForPagePath('voice-class')?.slug, one.slug)
  assert.deepEqual(getClassRooms(one).map((e) => e.slug), [one.slug, two.slug])
  assert.deepEqual(getClassRooms(two).map((e) => e.slug), [one.slug, two.slug])
})

test('letters: same words, 12 hours later, links to its own calendar page and recording', () => {
  assert.equal(two.letterSchedule!.length, one.letterSchedule!.length)
  one.letterSchedule!.forEach((letter, i) => {
    const moved = two.letterSchedule![i]
    assert.equal(moved.key, letter.key)
    assert.equal(moved.subject, letter.subject)
    assert.equal(moved.body, letter.body)
    assert.equal(Date.parse(moved.sendAtIso) - Date.parse(letter.sendAtIso), 12 * H, letter.key)
  })
  const links = JSON.stringify(two.letterSchedule!.map((l) => l.links ?? {}))
  assert.ok(links.includes('january-12-us') && !links.includes('january-12"'))
  assert.ok(links.includes('voice-recording-jan-us') && !links.includes('voice-recording-jan"'))
  const at = (key: string) => two.letterSchedule!.find((l) => l.key === key)!
  assert.equal(at('e2-setup').audience!.signedUpBeforeIso, at('e2-setup').sendAtIso)
  assert.equal(at('e2-setup-late').audience!.signedUpAfterIso, at('e2-setup').sendAtIso)
  assert.equal(at('e4-one-hour').sendAtIso, '2027-01-13T07:00:00+08:00')
})

test('confirmation carries the New York time and room 2 Zoom', () => {
  const { text } = buildLetterConfirmation(two.emailConfig!.letterConfirmation!, 'Ann Lee', two.zoomLink)
  assert.match(text, /Tuesday 12 Jan, 7 PM New York time/)
  assert.match(text, /87523928659/)
})

test('each visitor lands on a time they can make', () => {
  const rooms = [toClassRoom(one)!, toClassRoom(two)!]
  const now = new Date('2026-12-22T12:00:00Z')
  const pick = (timeZone: string, param?: string, at = now) => pickRoom(rooms, { timeZone, param, now: at }).slug
  for (const tz of ['America/New_York', 'America/Chicago', 'America/Los_Angeles', 'America/Halifax', 'Australia/Sydney']) assert.equal(pick(tz), two.slug, tz)
  for (const tz of ['Europe/London', 'Europe/Berlin', 'Africa/Accra', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Makassar', 'Asia/Singapore']) assert.equal(pick(tz), one.slug, tz)
  assert.equal(pick('Europe/London', 'us'), two.slug)
  assert.equal(pick('America/New_York', 'main'), one.slug)
  // Room 1 is over, room 2 still to come: everybody gets room 2, even with ?room=main.
  const between = new Date('2027-01-12T15:00:00Z')
  assert.equal(pick('Europe/London', undefined, between), two.slug)
  assert.equal(pick('Europe/London', 'main', between), two.slug)
})
