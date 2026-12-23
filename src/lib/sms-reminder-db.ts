import { supabase } from '@/lib/supabase'
import type { SmsReminderKind, SmsReminderRecipient } from '@/lib/sms-reminder'

/**
 * People who ticked the text box for this class, still have a confirmed seat
 * and never withdrew. A cancelled sign-up gets no more texts.
 */
export async function listSmsReminderRecipients(eventSlug: string): Promise<SmsReminderRecipient[]> {
  const { data: consents, error: consentError } = await supabase
    .from('sms_consents')
    .select('attendee_email, phone, consented_at')
    .eq('event_slug', eventSlug)
    .is('withdrawn_at', null)
    .order('consented_at', { ascending: true })
  if (consentError) throw new Error(`Failed to read SMS consents: ${consentError.message}`)
  if (!consents || consents.length === 0) return []

  const { data: registrations, error: registrationError } = await supabase
    .from('event_registrations')
    .select('attendee_name, attendee_email')
    .eq('event_slug', eventSlug)
    .eq('status', 'confirmed')
  if (registrationError) throw new Error(`Failed to read registrations: ${registrationError.message}`)

  const names = new Map<string, string>()
  for (const row of registrations ?? []) {
    names.set(String(row.attendee_email).trim().toLowerCase(), String(row.attendee_name ?? ''))
  }

  return consents
    .filter((row) => names.has(String(row.attendee_email).trim().toLowerCase()))
    .map((row) => ({
      attendeeEmail: String(row.attendee_email).trim().toLowerCase(),
      attendeeName: names.get(String(row.attendee_email).trim().toLowerCase()) ?? '',
      phone: String(row.phone),
      consentedAt: String(row.consented_at),
    }))
}

/** Claims the slot before sending. A unique-key clash means it was already claimed. */
export async function claimSmsSend(input: {
  eventSlug: string
  phone: string
  kind: SmsReminderKind
  attendeeEmail: string
  body: string
}): Promise<boolean> {
  const { error } = await supabase.from('sms_sends').insert({
    event_slug: input.eventSlug,
    phone: input.phone,
    kind: input.kind,
    attendee_email: input.attendeeEmail,
    body: input.body,
    status: 'sending',
  })
  if (!error) return true
  if (error.code === '23505') return false
  throw new Error(`Failed to claim SMS send: ${error.message}`)
}

export async function markSmsSent(input: { eventSlug: string; phone: string; kind: SmsReminderKind; sid: string }) {
  const { error } = await supabase
    .from('sms_sends')
    .update({ status: 'sent', twilio_sid: input.sid, updated_at: new Date().toISOString() })
    .eq('event_slug', input.eventSlug)
    .eq('phone', input.phone)
    .eq('kind', input.kind)
  if (error) throw new Error(`Failed to mark SMS sent: ${error.message}`)
}

export async function markSmsFailed(input: { eventSlug: string; phone: string; kind: SmsReminderKind; error: string }) {
  const { error } = await supabase
    .from('sms_sends')
    .update({ status: 'failed', error: input.error.slice(0, 500), updated_at: new Date().toISOString() })
    .eq('event_slug', input.eventSlug)
    .eq('phone', input.phone)
    .eq('kind', input.kind)
  if (error) throw new Error(`Failed to mark SMS failed: ${error.message}`)
}
