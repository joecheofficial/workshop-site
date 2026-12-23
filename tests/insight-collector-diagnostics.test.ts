import assert from 'node:assert/strict'
import test from 'node:test'
import { createRequire } from 'node:module'

const { trackInsightEvent } = createRequire(import.meta.url)('../src/lib/insight-to-fix.ts') as typeof import('../src/lib/insight-to-fix')

const payload = {
  route: '/events/checkout',
  email: 'diagnostic@example.invalid',
  sessionId: 'synthetic-journey',
  properties: { event_slug: 'synthetic-workshop' },
}

test('collector diagnostics classify failures without contacting a provider or leaking payload data', async (t) => {
  const env = process.env as Record<string, string | undefined>
  const originalMode = env.NODE_ENV
  const originalUrl = env.INSIGHT_TO_FIX_COLLECTOR_URL
  const originalFetch = globalThis.fetch
  const warnings = t.mock.method(console, 'warn', () => {})
  const calls: { url: string, body: string | null }[] = []
  let response: Response | Error = new Response('{}', { status: 201 })
  globalThis.fetch = (async (url, options) => {
    assert.equal(String(url), 'https://fixture.invalid/collector')
    assert.ok(options?.signal instanceof AbortSignal)
    calls.push({ url: String(url), body: String(options?.body) })
    if (response instanceof Error) throw response
    return response
  }) as typeof fetch

  try {
    env.NODE_ENV = 'production'
    delete env.INSIGHT_TO_FIX_COLLECTOR_URL
    assert.deepEqual(await trackInsightEvent('initial_email_sent', payload), { status: 'not_configured' })
    assert.equal(calls.length, 0)

    env.INSIGHT_TO_FIX_COLLECTOR_URL = 'https://fixture.invalid/collector'
    response = new Response('{}', { status: 503 })
    assert.deepEqual(await trackInsightEvent('initial_email_sent', payload), { status: 'http_error', httpStatus: 503 })

    response = new DOMException('synthetic timeout diagnostic@example.invalid', 'TimeoutError')
    assert.deepEqual(await trackInsightEvent('initial_email_sent', payload), { status: 'timeout' })

    response = new Error('synthetic network error diagnostic@example.invalid')
    assert.deepEqual(await trackInsightEvent('initial_email_sent', payload), { status: 'network_error' })

    response = new Response('{}', { status: 202 })
    assert.deepEqual(await trackInsightEvent('initial_email_sent', payload), { status: 'unverified_response', httpStatus: 202 })

    response = new Response('{}', { status: 201 })
    assert.deepEqual(await trackInsightEvent('initial_email_sent', payload), { status: 'accepted' })
    assert.deepEqual(await trackInsightEvent('initial_email_sent', payload), { status: 'accepted' })
    assert.equal(calls.length, 6)
    // Until the receiver authorizes idempotency, preserve the same payload contract.
    assert.deepEqual(JSON.parse(calls.at(-1)!.body!), JSON.parse(calls.at(-2)!.body!))
    assert.equal(Object.hasOwn(JSON.parse(calls.at(-1)!.body!), 'event_id'), false)
    const logs = JSON.stringify(warnings.mock.calls.map(call => call.arguments))
    assert.match(logs, /not configured/)
    assert.match(logs, /503/)
    assert.match(logs, /timeout/)
    assert.doesNotMatch(logs, /diagnostic@example\.invalid|fixture\.invalid|synthetic-journey/)
  } finally {
    globalThis.fetch = originalFetch
    if (originalMode === undefined) delete env.NODE_ENV
    else env.NODE_ENV = originalMode
    if (originalUrl === undefined) delete env.INSIGHT_TO_FIX_COLLECTOR_URL
    else env.INSIGHT_TO_FIX_COLLECTOR_URL = originalUrl
  }
})
