// Automatic class reminder texts (Illy 9 Dec 2026, "Yes, build reminders").
//
// Only people who ticked the optional text box get these, and only the four
// texts Illy approved. The registered Twilio campaign covers confirmations,
// reminders, time changes and answers to questions, and says "we do not send
// promotions": never add an offer, an "apply" push or a sales line here
// without a new campaign AND new tick-box wording (see sms-consent.ts).
//
// Times: the day-before text goes at 12:00 New York time on the New York day
// before the class. Every text says times in ET because the registration only
// covers US numbers.

import type { EventDefinition } from '@/lib/events'

export type SmsReminderKind = 'confirmation' | 'day_before' | 't15m' | 'started'

export const SMS_REMINDER_KINDS: SmsReminderKind[] = ['confirmation', 'day_before', 't15m', 'started']

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const SMS_TIME_ZONE = 'America/New_York'
const SITE = 'workshop.mastermindshq.business'

/** No confirmation once the class is this close; the 15-minute text covers it. */
const CONFIRMATION_CUTOFF_MS = 45 * MINUTE
/** The day-before text can catch up for this long if a cron run was missed. */
const DAY_BEFORE_WINDOW_MS = 3 * HOUR
const T15M_LEAD_MS = 15 * MINUTE
const STARTED_DELAY_MS = 5 * MINUTE
const STARTED_WINDOW_MS = 15 * MINUTE

function zonedParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    weekday: 'short',
  }).formatToParts(date)
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour: Number(get('hour')),
    minute: Number(get('minute')),
    second: Number(get('second')),
    weekday: get('weekday'),
  }
}

/** The UTC instant of a wall-clock time in a time zone. */
export function zonedWallTimeToDate(
  input: { year: number; month: number; day: number; hour: number; minute?: number },
  timeZone: string,
): Date {
  const wallAsUtc = Date.UTC(input.year, input.month - 1, input.day, input.hour, input.minute ?? 0)
  let guess = wallAsUtc
  for (let i = 0; i < 2; i += 1) {
    const p = zonedParts(new Date(guess), timeZone)
    const shownAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
    guess += wallAsUtc - shownAsUtc
  }
  return new Date(guess)
}

/** 12:00 New York time on the New York calendar day before the class. */
export function getDayBeforeSendAt(startIso: string): Date {
  const start = zonedParts(new Date(startIso), SMS_TIME_ZONE)
  const dayBefore = new Date(Date.UTC(start.year, start.month - 1, start.day - 1))
  return zonedWallTimeToDate(
    {
      year: dayBefore.getUTCFullYear(),
      month: dayBefore.getUTCMonth() + 1,
      day: dayBefore.getUTCDate(),
      hour: 12,
    },
    SMS_TIME_ZONE,
  )
}

/** "7 AM" or "7:30 AM", New York time. */
export function formatSmsTime(iso: string): string {
  const p = zonedParts(new Date(iso), SMS_TIME_ZONE)
  const suffix = p.hour >= 12 ? 'PM' : 'AM'
  const hour12 = p.hour % 12 === 0 ? 12 : p.hour % 12
  return p.minute === 0 ? `${hour12} ${suffix}` : `${hour12}:${String(p.minute).padStart(2, '0')} ${suffix}`
}

/** "Tue 12 Jan at 7 AM ET". */
export function formatSmsWhen(iso: string): string {
  const p = zonedParts(new Date(iso), SMS_TIME_ZONE)
  const month = new Intl.DateTimeFormat('en-US', { timeZone: SMS_TIME_ZONE, month: 'short' }).format(new Date(iso))
  return `${p.weekday} ${p.day} ${month} at ${formatSmsTime(iso)} ET`
}

export function getEventSmsLink(event: Pick<EventDefinition, 'slug' | 'publicPath'>): string {
  return `${SITE}/events/${event.publicPath ?? event.slug}`
}

function firstName(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? ''
  return first.length > 0 && first.length <= 30 ? first : ''
}

/** The four approved texts, word for word (Illy 9 Dec 2026). */
export function buildSmsReminderBody(input: {
  kind: SmsReminderKind
  event: Pick<EventDefinition, 'slug' | 'publicPath' | 'title' | 'smsDayBeforeNote'> & { calendarEvent?: { startIso?: string } }
  attendeeName: string
}): string {
  const startIso = input.event.calendarEvent?.startIso
  if (!startIso) throw new Error(`Event ${input.event.slug} has no start time.`)
  const title = input.event.title

  switch (input.kind) {
    case 'confirmation': {
      const name = firstName(input.attendeeName)
      const hi = name ? `Hi ${name}` : 'Hi'
      return `Masterminds HQ: ${hi}, you're in for ${title} on ${formatSmsWhen(startIso)}. Your Zoom link is in your email. Reply STOP to opt out, HELP for help.`
    }
    case 'day_before': {
      const note = input.event.smsDayBeforeNote?.trim()
      return `Masterminds HQ: Reminder, ${title} is tomorrow at ${formatSmsTime(startIso)} ET.${note ? ` ${note}` : ''} Details: ${getEventSmsLink(input.event)}. Reply STOP to opt out.`
    }
    case 't15m':
      return 'Masterminds HQ: We start in 15 minutes. Your Zoom link is in your email. Reply STOP to opt out.'
    case 'started':
      return "Masterminds HQ: We just started and we're getting into it. Jump in now, your Zoom link is in your email. Reply STOP to opt out."
  }
}

/** Which texts are due right now for a class that starts at startIso. */
export function getDueSmsReminderKinds(startIso: string, now: Date): SmsReminderKind[] {
  const start = new Date(startIso).getTime()
  const t = now.getTime()
  const due: SmsReminderKind[] = []

  if (t < start - CONFIRMATION_CUTOFF_MS) due.push('confirmation')

  const dayBefore = getDayBeforeSendAt(startIso).getTime()
  if (t >= dayBefore && t < dayBefore + DAY_BEFORE_WINDOW_MS && t < start - HOUR) due.push('day_before')

  if (t >= start - T15M_LEAD_MS && t < start) due.push('t15m')

  if (t >= start + STARTED_DELAY_MS && t < start + STARTED_DELAY_MS + STARTED_WINDOW_MS) due.push('started')

  return due
}

export type SmsReminderRecipient = {
  attendeeName: string
  attendeeEmail: string
  phone: string
  consentedAt: string
}

export type SmsReminderRunResult = {
  slug: string
  kind: SmsReminderKind
  recipientCount: number
  sentCount: number
  skippedCount: number
  dryRun: boolean
  errors: string[]
}

export type RunSmsRemindersDeps = {
  /** Ticked-box sign-ups with a confirmed registration and no withdrawal. */
  listRecipients: (eventSlug: string) => Promise<SmsReminderRecipient[]>
  /** Claims the (event, phone, kind) slot. False = already claimed, skip. */
  claimSend: (input: { eventSlug: string; phone: string; kind: SmsReminderKind; attendeeEmail: string; body: string }) => Promise<boolean>
  sendSms: (input: { to: string; body: string }) => Promise<{ sid: string }>
  markSent: (input: { eventSlug: string; phone: string; kind: SmsReminderKind; sid: string }) => Promise<void>
  markFailed: (input: { eventSlug: string; phone: string; kind: SmsReminderKind; error: string }) => Promise<void>
}

export async function runSmsReminders(
  input: { now: Date; dryRun: boolean; slug?: string | null; events: EventDefinition[] },
  deps: RunSmsRemindersDeps,
): Promise<{ results: SmsReminderRunResult[] }> {
  const results: SmsReminderRunResult[] = []
  const events = input.slug ? input.events.filter((event) => event.slug === input.slug) : input.events

  for (const event of events) {
    const startIso = event.calendarEvent?.startIso
    if (!startIso) continue

    const dueKinds = getDueSmsReminderKinds(startIso, input.now)
    if (dueKinds.length === 0) continue

    const recipients = dedupeByPhone(await deps.listRecipients(event.slug))
      // A consent given after the class started never earns a text.
      .filter((recipient) => new Date(recipient.consentedAt).getTime() < new Date(startIso).getTime())

    for (const kind of dueKinds) {
      const result: SmsReminderRunResult = {
        slug: event.slug,
        kind,
        recipientCount: recipients.length,
        sentCount: 0,
        skippedCount: 0,
        dryRun: input.dryRun,
        errors: [],
      }

      for (const recipient of recipients) {
        const body = buildSmsReminderBody({ kind, event, attendeeName: recipient.attendeeName })
        if (input.dryRun) {
          result.sentCount += 1
          continue
        }

        const claimed = await deps.claimSend({
          eventSlug: event.slug,
          phone: recipient.phone,
          kind,
          attendeeEmail: recipient.attendeeEmail,
          body,
        })
        if (!claimed) {
          result.skippedCount += 1
          continue
        }

        try {
          const { sid } = await deps.sendSms({ to: recipient.phone, body })
          await deps.markSent({ eventSlug: event.slug, phone: recipient.phone, kind, sid })
          result.sentCount += 1
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown error.'
          result.errors.push(`${maskPhone(recipient.phone)} ${kind}: ${message}`)
          await deps.markFailed({ eventSlug: event.slug, phone: recipient.phone, kind, error: message }).catch(() => {})
        }
      }

      if (result.recipientCount > 0) results.push(result)
    }
  }

  return { results }
}

function dedupeByPhone(recipients: SmsReminderRecipient[]): SmsReminderRecipient[] {
  const seen = new Map<string, SmsReminderRecipient>()
  for (const recipient of recipients) {
    if (!seen.has(recipient.phone)) seen.set(recipient.phone, recipient)
  }
  return [...seen.values()]
}

export function maskPhone(phone: string): string {
  return phone.length > 6 ? `${phone.slice(0, 5)}...${phone.slice(-2)}` : '***'
}
