import assert from 'node:assert/strict'
import test from 'node:test'
process.env.RESEND_API_KEY = 'test_key'

test('one confirmation lists every guest, escapes names, keeps chat/intake links, and uses a per-booking delivery key', async () => {
  const { sendEventConfirmationEmail } = await import('../src/lib/event-confirmation-email')
  const { getEventBySlug } = await import('../src/lib/events')
  const requests: { body: any; key: string | null }[] = []
  const original = globalThis.fetch
  globalThis.fetch = (async (url, init) => {
    assert.equal(url, 'https://api.resend.com/emails')
    requests.push({ body: JSON.parse(init?.body as string), key: new Headers(init?.headers).get('Idempotency-Key') })
    return new Response(JSON.stringify({ id: 'test-only' }), { status: 200 })
  }) as typeof fetch
  try {
    const event = getEventBySlug('joechella-big-one-december-11-2026')!
    const input = { event, attendeeName: 'Buyer', attendeeEmail: 'buyer@example.com', ticketNames: ['A <script>', 'Guest Two'], bookingId: 'cs_group' }
    await sendEventConfirmationEmail(input)
    await sendEventConfirmationEmail({ ...input, bookingId: 'cs_second' })
    assert.deepEqual(requests[0].body.to, ['buyer@example.com'])
    assert.ok(requests[0].body.html.includes('A &lt;script&gt;'))
    assert.ok(requests[0].body.html.includes('Guest Two'))
    assert.ok(requests[0].body.html.includes('CEsNw9aZRD748hbyeeEef0'))
    assert.ok(requests[0].body.html.includes('LRhp7sehzzpMPVtbA'))
    assert.notEqual(requests[0].key, requests[1].key)
    assert.equal(requests[0].key, 'event-booking-cs_group')
  } finally { globalThis.fetch = original }
})
