import { supabase } from '@/lib/supabase'
import { newLetterCode, type PersonalLetterRow } from '@/lib/personal-letter'

/** Database side of Joe's personal letter (tables from migration 022). */

const ROW_COLUMNS = 'code, event_slug, attendee_email, line_came, line_missed, line_source, line_status, wa_target, display_name'

export async function getPersonalLetter(code: string): Promise<PersonalLetterRow | null> {
  const { data, error } = await supabase.from('personal_letters').select(ROW_COLUMNS).eq('code', code).maybeSingle()
  if (error) throw new Error(`personal letter read error: ${error.message}`)
  return (data as PersonalLetterRow | null) ?? null
}

export async function getLetterRegistration(
  slug: string,
  email: string,
): Promise<{ attendee_name: string | null; attended: boolean | null } | null> {
  // Emails are stored as typed, so match case-insensitively here (not with ilike,
  // where _ and % in an address would act as wildcards).
  const { data, error } = await supabase
    .from('event_registrations')
    .select('attendee_name, attendee_email, attended, registered_at')
    .eq('event_slug', slug)
    .eq('status', 'confirmed')
    .order('registered_at', { ascending: true })
  if (error) throw new Error(`registration read error: ${error.message}`)
  const target = email.trim().toLowerCase()
  const rows = (data ?? []).filter((r) => String(r.attendee_email ?? '').trim().toLowerCase() === target)
  if (rows.length === 0) return null
  // Same person signed up twice: came = came on any row.
  const attended = rows.some((r) => r.attended === true) ? true : rows[0].attended
  return { attendee_name: rows[0].attendee_name, attended }
}

/**
 * The letter code for one reader, made on first use. The generator script
 * (scripts/personal-letters.mjs) normally makes every row first, with the
 * drafted line; someone who signed up later gets a row here with no line, so
 * their letter shows the warm fallback line.
 */
export async function ensurePersonalLetterCode(slug: string, email: string): Promise<string> {
  const normalized = email.trim().toLowerCase()
  const existing = await supabase
    .from('personal_letters')
    .select('code')
    .eq('event_slug', slug)
    .eq('attendee_email', normalized)
    .maybeSingle()
  if (existing.error) throw new Error(`letter code read error: ${existing.error.message}`)
  if (existing.data?.code) return existing.data.code

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const code = newLetterCode()
    const { error } = await supabase
      .from('personal_letters')
      .insert({ code, event_slug: slug, attendee_email: normalized, line_source: 'auto', line_status: 'draft' })
    if (!error) return code
    if (error.code !== '23505') throw new Error(`letter code insert error: ${error.message}`)
    // 23505: either the code collided (retry) or another run made this person's row (read it).
    const again = await supabase
      .from('personal_letters')
      .select('code')
      .eq('event_slug', slug)
      .eq('attendee_email', normalized)
      .maybeSingle()
    if (again.data?.code) return again.data.code
  }
  throw new Error('letter code insert error: could not make a unique code')
}

export const LETTER_EVENT_KINDS = ['open', 'read_end', 'pick', 'words', 'wa_click', 'book_click', 'apply_click'] as const
export type LetterEventKind = (typeof LETTER_EVENT_KINDS)[number]
const ONCE_KINDS: LetterEventKind[] = ['open', 'read_end']

export async function recordLetterEvent(code: string, kind: LetterEventKind, detail: string | null): Promise<void> {
  if (ONCE_KINDS.includes(kind)) {
    const { data, error } = await supabase
      .from('personal_letter_events')
      .select('id')
      .eq('code', code)
      .eq('kind', kind)
      .limit(1)
    if (error) throw new Error(`letter event read error: ${error.message}`)
    if (data && data.length > 0) return
  }
  const { error } = await supabase.from('personal_letter_events').insert({ code, kind, detail })
  if (error) throw new Error(`letter event insert error: ${error.message}`)
}
