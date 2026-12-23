import { test } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'crypto'
import { buildCompleteRegistrationEvent, mayTrackServerSide, newSignupEventId, sendSignupToMeta, type MetaSignupInput } from '@/lib/meta-capi'

const sha = (v: string) => crypto.createHash('sha256').update(v).digest('hex')

const base: MetaSignupInput = {
  eventId: 'mhq_reg_test-1',
  eventTitle: 'Make AI Sound Exactly Like You',
  eventSlug: 'voice-class',
  email: '  Jane.Doe@Example.com ',
  name: 'Jane Müller-Doe',
  phoneE164: '+1 (646) 555-0100',
  meta: { meta_consent: 'not_required', meta_ip: '203.0.113.9', meta_ua: 'UA', meta_fbp: 'fb.1.1.2', meta_fbc: 'fb.1.1.abc' },
  sourceUrl: 'https://workshop.mastermindshq.business/events/voice-class?fbclid=abc&utm_source=meta',
}

function withEnv(values: Record<string, string | undefined>, fn: () => Promise<void>) {
  const keys = ['META_CAPI_ACCESS_TOKEN', 'META_CAPI_ACCESS_TOKEN_417']
  const saved = Object.fromEntries(keys.map((k) => [k, process.env[k]]))
  for (const k of keys) delete process.env[k]
  Object.assign(process.env, Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined)))
  return fn().finally(() => {
    for (const k of keys) {
      if (saved[k] === undefined) delete process.env[k]
      else process.env[k] = saved[k]
    }
  })
}

test('event carries the shared event id, hashed identity and no raw PII', () => {
  const event = buildCompleteRegistrationEvent(base, 1_700_000_000_000)
  assert.equal(event.event_name, 'CompleteRegistration')
  assert.equal(event.event_id, 'mhq_reg_test-1')
  assert.equal(event.event_time, 1_700_000_000)
  assert.equal(event.action_source, 'website')
  // Query string (fbclid, utm) is stripped from the URL sent to Meta.
  assert.equal(event.event_source_url, 'https://workshop.mastermindshq.business/events/voice-class')
  const user = event.user_data as Record<string, unknown>
  assert.deepEqual(user.em, [sha('jane.doe@example.com')])
  assert.deepEqual(user.ph, [sha('16465550100')])
  assert.deepEqual(user.fn, [sha('jane')])
  assert.deepEqual(user.ln, [sha('mullerdoe')])
  assert.equal(user.fbc, 'fb.1.1.abc')
  assert.equal(user.fbp, 'fb.1.1.2')
  assert.equal(user.client_ip_address, '203.0.113.9')
  assert.ok(!JSON.stringify(event).includes('Jane'))
  assert.ok(!JSON.stringify(event).includes('example.com'))
  assert.deepEqual(event.custom_data, { content_name: 'Make AI Sound Exactly Like You', value: 0, currency: 'USD', status: 'free' })
})

test('non-Latin names are kept for matching', () => {
  const user = buildCompleteRegistrationEvent({ ...base, name: 'Ελένη Παπαδοπούλου' }).user_data as Record<string, unknown>
  assert.deepEqual(user.fn, [sha('ελενη')])
  assert.deepEqual(user.ln, [sha('παπαδοπουλου')])
})

test('foreign or missing source URL falls back to the class page', () => {
  assert.equal(buildCompleteRegistrationEvent({ ...base, sourceUrl: 'https://evil.example/x' }).event_source_url, 'https://workshop.mastermindshq.business/events/voice-class')
  assert.equal(buildCompleteRegistrationEvent({ ...base, sourceUrl: null }).event_source_url, 'https://workshop.mastermindshq.business/events/voice-class')
})

test('only granted or not-required consent may be tracked', () => {
  assert.equal(mayTrackServerSide({ meta_consent: 'granted' }), true)
  assert.equal(mayTrackServerSide({ meta_consent: 'not_required' }), true)
  assert.equal(mayTrackServerSide({ meta_consent: 'denied' }), false)
  assert.equal(mayTrackServerSide({ meta_consent: 'unknown' }), false)
  assert.equal(mayTrackServerSide({}), false)
})

test('event ids are unique and prefixed', () => {
  const a = newSignupEventId()
  assert.match(a, /^mhq_reg_[0-9a-f-]{36}$/)
  assert.notEqual(a, newSignupEventId())
})

test('denied consent sends nothing', async () => {
  const realFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = (async () => { calls++; return new Response('{}') }) as typeof fetch
  try {
    await withEnv({ META_CAPI_ACCESS_TOKEN: 'tok' }, async () => {
      const result = await sendSignupToMeta({ ...base, meta: { meta_consent: 'denied' } })
      assert.deepEqual(result, { sent: false, reason: 'consent' })
    })
  } finally { globalThis.fetch = realFetch }
  assert.equal(calls, 0)
})

test('no token means not configured and no network call', async () => {
  const realFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = (async () => { calls++; return new Response('{}') }) as typeof fetch
  try {
    await withEnv({}, async () => {
      assert.deepEqual(await sendSignupToMeta(base), { sent: false, reason: 'not_configured' })
    })
  } finally { globalThis.fetch = realFetch }
  assert.equal(calls, 0)
})

test('sends to both pixels with their own tokens and reports acceptance', async () => {
  const realFetch = globalThis.fetch
  const seen: { url: string; body: Record<string, unknown> }[] = []
  globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
    seen.push({ url: String(url), body: JSON.parse(String(init?.body)) })
    const accepted = String(url).includes('143350696292417')
    return new Response(JSON.stringify(accepted ? { events_received: 1 } : { error: { message: 'bad' } }), { status: accepted ? 200 : 400 })
  }) as typeof fetch
  try {
    await withEnv({ META_CAPI_ACCESS_TOKEN: 'base-tok\n', META_CAPI_ACCESS_TOKEN_417: ' tok-417 ' }, async () => {
      const result = await sendSignupToMeta(base, { testEventCode: 'TEST12345' })
      assert.equal(result.sent, true)
      assert.deepEqual(result.sent && result.pixels.sort((a, b) => a.id.localeCompare(b.id)), [
        { id: '1412328130577658', accepted: false },
        { id: '143350696292417', accepted: true },
      ])
    })
  } finally { globalThis.fetch = realFetch }
  assert.equal(seen.length, 2)
  assert.ok(seen.some((c) => c.url.includes('/1412328130577658/events?access_token=base-tok')))
  assert.ok(seen.some((c) => c.url.includes('/143350696292417/events?access_token=tok-417')))
  for (const call of seen) {
    assert.equal(call.body.test_event_code, 'TEST12345')
    assert.equal((call.body.data as Record<string, unknown>[])[0].event_id, 'mhq_reg_test-1')
  }
})

test('a network failure never throws', async () => {
  const realFetch = globalThis.fetch
  globalThis.fetch = (async () => { throw new Error('down') }) as typeof fetch
  try {
    await withEnv({ META_CAPI_ACCESS_TOKEN: 'tok' }, async () => {
      const result = await sendSignupToMeta(base)
      assert.equal(result.sent, true)
      assert.ok(result.sent && result.pixels.every((p) => !p.accepted))
    })
  } finally { globalThis.fetch = realFetch }
})
