import { randomUUID } from 'crypto'
import { supabase } from '@/lib/supabase'
import { generateToken } from '@/lib/event-tokens'
import { JOECHELLA_SLUG, validateTicketNames } from '@/lib/joechella-tickets'

/** One atomic insert, one real row per person, retriable by session + ticket index. */
export async function saveJoechellaTicketHolders(input: {
  names: string[]; email: string; sessionId: string; totalCents: number; registeredAt: string
}) {
  const names = validateTicketNames(JOECHELLA_SLUG, input.names)!
  if (!Number.isSafeInteger(input.totalCents) || input.totalCents <= 0 || !input.sessionId.startsWith('cs_')) throw new Error('Invalid paid group booking.')
  const unitCents = Math.floor(input.totalCents / names.length)
  const rows = names.map((name, index) => {
    const id = randomUUID()
    return {
      id, event_slug: JOECHELLA_SLUG, attendee_name: name,
      attendee_email: input.email.trim().toLowerCase(), stripe_session_id: input.sessionId,
      ticket_index: index + 1,
      amount_paid: (unitCents + (index === names.length - 1 ? input.totalCents % names.length : 0)) / 100,
      cancel_token: generateToken(`cancel:${id}`), status: 'confirmed', registered_at: input.registeredAt,
    }
  })
  const { error } = await supabase.from('event_registrations').upsert(rows, {
    onConflict: 'stripe_session_id,ticket_index', ignoreDuplicates: true,
  })
  if (error) throw new Error('Unable to record all ticket holders. Payment will be retried for registration.')
}
