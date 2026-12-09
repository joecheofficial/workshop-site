import { NextResponse, type NextRequest } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { getEventBySlug, getUpcomingLiveEvents } from '@/lib/events'
import { runSmsReminders } from '@/lib/sms-reminder'
import { claimSmsSend, listSmsReminderRecipients, markSmsFailed, markSmsSent } from '@/lib/sms-reminder-db'
import { sendTwilioSms } from '@/lib/twilio-sms'

export const runtime = 'nodejs'

function isAuthorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret) return false
  const expected = `Bearer ${secret}`
  const provided = request.headers.get('authorization') ?? ''
  if (provided.length !== expected.length) return false
  return timingSafeEqual(Buffer.from(provided), Buffer.from(expected))
}

/**
 * Class reminder texts, every 5 minutes. Nothing goes out unless
 * SMS_REMINDERS_LIVE=1 is set on the project: without it every run is a dry
 * run that only reports who would get which text. A custom `now` is only
 * accepted on a dry run, so nobody can make it send at the wrong time.
 */
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const url = new URL(request.url)
  const live = process.env.SMS_REMINDERS_LIVE?.trim() === '1'
  const dryRun = !live || url.searchParams.get('dryRun') === '1'
  const slug = url.searchParams.get('slug')
  const nowParam = dryRun ? url.searchParams.get('now') : null
  const now = nowParam ? new Date(nowParam) : new Date()

  if (Number.isNaN(now.getTime())) {
    return NextResponse.json({ error: 'Invalid now parameter.' }, { status: 400 })
  }

  const events = slug
    ? ([getEventBySlug(slug)].filter(Boolean) as ReturnType<typeof getUpcomingLiveEvents>)
    : getUpcomingLiveEvents(new Date(now.getTime() - 60 * 60 * 1000))

  const run = await runSmsReminders(
    { now, dryRun, slug, events },
    {
      listRecipients: listSmsReminderRecipients,
      claimSend: claimSmsSend,
      sendSms: sendTwilioSms,
      markSent: markSmsSent,
      markFailed: markSmsFailed,
    },
  )

  return NextResponse.json({ ok: true, live, dryRun, now: now.toISOString(), results: run.results })
}
