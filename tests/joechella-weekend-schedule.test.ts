import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { getEventBySlug } from '../src/lib/events'
const source = JSON.parse(readFileSync(new URL('./fixtures/joechella-weekend-app.json', import.meta.url), 'utf8'))
const event = getEventBySlug('joechella-big-one-december-11-2026')!
const timeline = event.sections.filter(s => s.type === 'timeline')
function minutes(time: string) {
  const match = /^(\d+):(\d+) (AM|PM)$/.exec(time)!
  return Number(match[1]) % 12 * 60 + Number(match[2]) + (match[3] === 'PM' ? 720 : 0)
}

test('ticket page contains every Friday/Saturday app programme with matching title, start, end and location', () => {
  assert.equal(timeline.length, 2)
  for (const day of [3, 4]) {
    const items = timeline[day - 3].groups.flatMap(group => group.items)
    const expected = source.programme.filter((e: any) => e.day === day)
    assert.equal(items.length, expected.length)
    for (const entry of expected) {
      const item = items.find(item => item.title === entry.name)
      assert.ok(item, entry.name)
      const [start, end] = item.time.split(' to ')
      assert.equal(minutes(start), minutes(entry.time), entry.name)
      assert.equal((minutes(end) - minutes(start) + 1440) % 1440, entry.durationMin, entry.name)
      assert.ok(item.body?.includes(entry.space), entry.name)
    }
  }
})

test('public weekend programme has no onsite-only breakfast or production reset blocks', () => {
  const titles = timeline.flatMap(s => s.groups.flatMap(g => g.items.map(i => i.title)))
  assert.ok(!titles.some(t => /breakfast|brunch|closed|set.?up|collective intention/i.test(t)))
  assert.equal(titles.filter(t => t === 'Emergent Theatre').length, 1)
  const theatre = timeline.flatMap(s => s.groups.flatMap(g => g.items)).find(i => i.title === 'Emergent Theatre')!
  assert.equal(theatre.time, '8:00 PM to 10:00 PM')
  const held = timeline.flatMap(s => s.groups.flatMap(g => g.items)).find(i => i.title.startsWith('Somatic Leadership'))!
  assert.ok(held.body?.includes('Come solo or with a partner'))
})
