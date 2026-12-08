import assert from 'node:assert/strict'
import test from 'node:test'
import { JOECHELLA_SLUG, validateTicketNames, ticketNamesFromMetadata, buildTicketMetadata } from '../src/lib/joechella-tickets'
import { buildEventCheckoutSessionParams } from '../src/lib/event-checkout'
import { buildEventCheckoutRequestBody } from '../src/lib/event-registration-flow'
import { getEventBySlug } from '../src/lib/events'
import { saveJoechellaTicketHolders } from '../src/lib/joechella-ticket-db'
import { supabase } from '../src/lib/supabase'

test('named tickets survive checkout request and payment metadata, including Unicode names', () => {
  const names = ['Casey Lee', 'Éva 🦋', 'Sam & Alex']
  const body = buildEventCheckoutRequestBody({ slug: JOECHELLA_SLUG, attendeeName: names[0], attendeeEmail: 'buyer@example.com', ticketNames: names })
  assert.deepEqual(body.ticketNames, names)
  const event = getEventBySlug(JOECHELLA_SLUG)!
  const params = buildEventCheckoutSessionParams({ event, attendeeName: names[0], attendeeEmail: 'buyer@example.com', amount: 35, promo: null, baseUrl: 'https://example.com', mode: 'hosted', ticketNames: names })
  assert.equal(params.line_items?.[0].quantity, 3)
  assert.equal(params.line_items?.[0].price_data?.unit_amount, 3500)
  assert.deepEqual(ticketNamesFromMetadata(JOECHELLA_SLUG, params.metadata as Record<string, string>), names)
  assert.deepEqual(params.payment_intent_data?.metadata, params.metadata)
})

test('reject blank names, invalid quantities and attempts to book groups for other events', () => {
  for (const names of [[], [''], ['A', ' '], Array(11).fill('Guest'), ['x'.repeat(101)], ['A\nB'], [99]]) {
    assert.throws(() => validateTicketNames(JOECHELLA_SLUG, names))
  }
  assert.throws(() => validateTicketNames('another-event', ['A', 'B']))
  assert.throws(() => ticketNamesFromMetadata(JOECHELLA_SLUG, { ticket_quantity: '1.5' }))
  assert.throws(() => ticketNamesFromMetadata(JOECHELLA_SLUG, { ticket_quantity: '2', ticket_name_1: 'A' }))
  assert.equal(validateTicketNames('another-event', undefined), undefined)
  assert.deepEqual(buildTicketMetadata('another-event'), {})
})

test('paid guests are saved atomically, retries do not duplicate, and a second booking by the same buyer works', async () => {
  const stored = new Map<string, any>()
  const original = supabase.from
  ;(supabase as any).from = (table: string) => ({ upsert: async (rows: any[], options: any) => {
    assert.equal(table, 'event_registrations')
    assert.deepEqual(options, { onConflict: 'stripe_session_id,ticket_index', ignoreDuplicates: true })
    for (const row of rows) {
      const key = `${row.stripe_session_id}:${row.ticket_index}`
      if (!stored.has(key)) stored.set(key, row)
    }
    return { error: null }
  } })
  try {
    const input = { names: ['A Person', 'B Person', 'C Person'], email: 'BUYER@EXAMPLE.COM', sessionId: 'cs_group', totalCents: 10001, registeredAt: new Date().toISOString() }
    await saveJoechellaTicketHolders(input)
    await saveJoechellaTicketHolders(input)
    assert.equal(stored.size, 3)
    assert.deepEqual([...stored.values()].map(r => r.attendee_name), input.names)
    assert.equal([...stored.values()].reduce((n, r) => n + Math.round(r.amount_paid * 100), 0), 10001)
    assert.equal(new Set([...stored.values()].map(r => r.cancel_token)).size, 3)
    assert.ok([...stored.values()].every(r => r.attendee_email === 'buyer@example.com'))
    await saveJoechellaTicketHolders({ ...input, sessionId: 'cs_second' })
    assert.equal(stored.size, 6)
  } finally { (supabase as any).from = original }
})

test('a database failure propagates instead of confirming a paid booking with missing people', async () => {
  const original = supabase.from
  ;(supabase as any).from = () => ({ upsert: async () => ({ error: { message: 'database unavailable' } }) })
  try {
    await assert.rejects(saveJoechellaTicketHolders({ names: ['A Person'], email: 'a@example.com', sessionId: 'cs_failed', totalCents: 3500, registeredAt: new Date().toISOString() }))
    await assert.rejects(saveJoechellaTicketHolders({ names: ['A'], email: 'a@example.com', sessionId: 'cs_unpaid', totalCents: 0, registeredAt: new Date().toISOString() }))
  } finally { (supabase as any).from = original }
})
