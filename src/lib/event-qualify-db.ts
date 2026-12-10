import { supabase } from '@/lib/supabase'
import { isScreenedOut, type QualifyAnswers } from '@/lib/event-qualify'

export function buildQualifyRow(input: {
  eventSlug: string
  attendeeName: string
  attendeeEmail: string
  whatsappNumber?: string | null
  answers: QualifyAnswers
  acquisitionRef?: string
  pagePath?: string
}) {
  return {
    event_slug: input.eventSlug,
    attendee_name: input.attendeeName.trim().slice(0, 256),
    attendee_email: input.attendeeEmail.trim().toLowerCase(),
    whatsapp_number: input.whatsappNumber?.trim() || null,
    role: input.answers.role,
    revenue: input.answers.revenue,
    invest: input.answers.invest,
    qualified: !isScreenedOut(input.answers),
    acquisition_ref: input.acquisitionRef?.trim().toLowerCase() || null,
    page_path: input.pagePath?.trim().slice(0, 300) || null,
  }
}

/** One row per answered form on the ads page, screened out or not. Append-only. */
export async function saveQualifyAnswers(input: Parameters<typeof buildQualifyRow>[0]): Promise<void> {
  const { error } = await supabase.from('event_qualify_answers').insert(buildQualifyRow(input))
  if (error) throw new Error(`Failed to save qualifying answers: ${error.message}`)
}
