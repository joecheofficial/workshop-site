// One class, two live rooms (Joe 22 Dec 2026: "let's run the second room ... Wed 13 Jan at 8 AM
// Bali (Tue 12 Jan, 7 PM New York, 4 PM LA). Room 1 stays as it is.").
//
// Room 2 is its own event (own data slug, Zoom, calendar entry, reminder times), so sign-ups,
// emails and attendance never mix. It shares room 1's page: visitors see the time that suits
// their time zone and can switch with one tap.

import type { EventDefinition, EventLetter } from './events'

export type ClassRoom = { slug: string; startIso: string; endIso: string; param: string }

/** ISO time moved by some hours, always written in Bali/Singapore time (+08:00). */
export function shiftIso(iso: string, hours: number): string {
  const ms = new Date(iso).getTime() + hours * 3600e3
  return `${new Date(ms + 8 * 3600e3).toISOString().slice(0, 19)}+08:00`
}

/** Same letter, same words, later. `links` swaps the addresses that belong to one room. */
export function shiftLetter(letter: EventLetter, hours: number, links: Record<string, string>): EventLetter {
  const swap = (all?: Record<string, string>) =>
    all && Object.fromEntries(Object.entries(all).map(([text, href]) => [text, links[href] ?? href]))
  const { audience, variants } = letter
  return {
    ...letter,
    sendAtIso: shiftIso(letter.sendAtIso, hours),
    ...(letter.links ? { links: swap(letter.links) } : {}),
    ...(audience
      ? {
          audience: {
            ...audience,
            ...(audience.signedUpBeforeIso ? { signedUpBeforeIso: shiftIso(audience.signedUpBeforeIso, hours) } : {}),
            ...(audience.signedUpAfterIso ? { signedUpAfterIso: shiftIso(audience.signedUpAfterIso, hours) } : {}),
          },
        }
      : {}),
    ...(variants
      ? {
          variants: variants.map((variant) => ({
            ...variant,
            ...(variant.onlyIfSignedUpBeforeIso
              ? { onlyIfSignedUpBeforeIso: shiftIso(variant.onlyIfSignedUpBeforeIso, hours) }
              : {}),
          })),
        }
      : {}),
  }
}

export function toClassRoom(event: EventDefinition): ClassRoom | null {
  if (!event.calendarEvent) return null
  return {
    slug: event.slug,
    startIso: event.calendarEvent.startIso,
    endIso: event.calendarEvent.endIso,
    param: event.roomParam ?? 'main',
  }
}

function localHour(iso: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(iso))
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0)
  return get('hour') + get('minute') / 60
}

/** A start people can really make: 9 AM to before 10 PM, their time. */
function isGoodHour(iso: string, timeZone: string) {
  const hour = localHour(iso, timeZone)
  return hour >= 9 && hour < 22
}

/**
 * Which room to show first. ?room= wins, then the first open room at a good local hour, then
 * the first open room. A room that is over is never picked while another is still to come.
 */
export function pickRoom<T extends ClassRoom>(rooms: T[], input: { timeZone?: string; param?: string | null; now: Date }): T {
  const open = rooms.filter((room) => new Date(room.endIso).getTime() > input.now.getTime())
  const pool = open.length > 0 ? open : rooms
  const asked = input.param ? pool.find((room) => room.param === input.param) : undefined
  if (asked) return asked
  const { timeZone } = input
  return (timeZone ? pool.find((room) => isGoodHour(room.startIso, timeZone)) : undefined) ?? pool[0]
}
