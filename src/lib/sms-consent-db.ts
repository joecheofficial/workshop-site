import { supabase } from '@/lib/supabase'
import { SMS_CONSENT_SENDER, SMS_CONSENT_TEXT, SMS_CONSENT_VERSION } from '@/lib/sms-consent'

export function buildSmsConsentRow(input: {
  eventSlug: string
  attendeeEmail: string
  phone: string
  pagePath?: string
}) {
  return {
    event_slug: input.eventSlug,
    attendee_email: input.attendeeEmail.trim().toLowerCase(),
    phone: input.phone,
    sender: SMS_CONSENT_SENDER,
    purpose: 'class_updates',
    method: 'web_form_checkbox',
    page_path: input.pagePath?.trim().slice(0, 300) || null,
    // The server's own copy of the wording, never text sent by the browser.
    consent_text: SMS_CONSENT_TEXT,
    consent_version: SMS_CONSENT_VERSION,
  }
}

/** Append-only proof of who agreed to texts, when, where and to what words. */
export async function saveSmsConsent(input: Parameters<typeof buildSmsConsentRow>[0]): Promise<void> {
  const { error } = await supabase.from('sms_consents').insert(buildSmsConsentRow(input))
  if (error) throw new Error(`Failed to save SMS consent: ${error.message}`)
}
