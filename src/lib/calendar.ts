function toIcalDate(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function escapeIcal(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n')
}

export function buildGoogleCalendarUrl(params: {
  title: string
  startIso: string
  endIso: string
  location?: string
  description?: string
}): string {
  const start = toIcalDate(params.startIso)
  const end = toIcalDate(params.endIso)
  const url = new URL('https://calendar.google.com/calendar/render')
  url.searchParams.set('action', 'TEMPLATE')
  url.searchParams.set('text', params.title)
  url.searchParams.set('dates', `${start}/${end}`)
  if (params.location) url.searchParams.set('location', params.location)
  if (params.description) url.searchParams.set('details', params.description)
  return url.toString()
}

/**
 * Outlook web "add event" link. Works for outlook.com / hotmail / live
 * accounts (host 'live') and Microsoft 365 work accounts (host 'office').
 * Outlook desktop users take the .ics download instead. Added 23 Nov 2026
 * after a registrant on Outlook could not use the Google-only button.
 */
export function buildOutlookCalendarUrl(params: {
  title: string
  startIso: string
  endIso: string
  location?: string
  description?: string
  host?: 'live' | 'office'
}): string {
  const base = params.host === 'office' ? 'https://outlook.office.com' : 'https://outlook.live.com'
  const url = new URL(`${base}/calendar/0/deeplink/compose`)
  url.searchParams.set('path', '/calendar/action/compose')
  url.searchParams.set('rru', 'addevent')
  url.searchParams.set('subject', params.title)
  url.searchParams.set('startdt', new Date(params.startIso).toISOString().replace(/\.\d{3}Z$/, 'Z'))
  url.searchParams.set('enddt', new Date(params.endIso).toISOString().replace(/\.\d{3}Z$/, 'Z'))
  if (params.location) url.searchParams.set('location', params.location)
  if (params.description) url.searchParams.set('body', params.description)
  return url.toString()
}

export function buildIcalString(params: {
  uid: string
  title: string
  startIso: string
  endIso: string
  location?: string
  description?: string
  // When set, produces a METHOD:REQUEST invite (Accept/Decline in email clients).
  // Omit for a plain METHOD:PUBLISH download.
  organizer?: { name: string; email: string }
  attendee?: { name: string; email: string }
  // Increment on updates so clients replace rather than duplicate the event.
  sequence?: number
}): string {
  const start = toIcalDate(params.startIso)
  const end = toIcalDate(params.endIso)
  const stamp = toIcalDate(new Date().toISOString())
  const method = params.organizer ? 'REQUEST' : 'PUBLISH'

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Masterminds HQ//Workshop Site//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${method}`,
    'BEGIN:VEVENT',
    `UID:${params.uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SEQUENCE:${params.sequence ?? 0}`,
    `SUMMARY:${escapeIcal(params.title)}`,
  ]
  if (params.organizer) {
    lines.push(
      `ORGANIZER;CN=${escapeIcal(params.organizer.name)}:mailto:${params.organizer.email}`,
    )
  }
  if (params.attendee) {
    lines.push(
      `ATTENDEE;RSVP=TRUE;CN=${escapeIcal(params.attendee.name)}:mailto:${params.attendee.email}`,
    )
  }
  if (params.location) lines.push(`LOCATION:${escapeIcal(params.location)}`)
  if (params.description) lines.push(`DESCRIPTION:${escapeIcal(params.description)}`)
  lines.push('END:VEVENT', 'END:VCALENDAR')

  return lines.join('\r\n')
}

/**
 * The canonical calendar description for an event, so the Google Calendar copy
 * stays in step with the page instead of drifting into a stale hand-written blurb.
 */
export function buildEventCalendarDescription(event: {
  title: string
  summary: string
  slug: string
  publicPath?: string
  zoomLink?: string
  durationLabel?: string
}) {
  const lines: string[] = []
  if (event.zoomLink) lines.push(`Join on Zoom: ${event.zoomLink}`, '')
  lines.push(event.title, '', event.summary)
  if (event.durationLabel) lines.push('', event.durationLabel)
  lines.push('', `Event page: https://workshop.mastermindshq.business/events/${event.publicPath ?? event.slug}`)
  return lines.join('\n')
}
