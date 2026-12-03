import assert from 'node:assert/strict'
import test from 'node:test'

import { POST } from '../src/app/api/events/checkout-session/route'
import { trackInsightEvent } from '../src/lib/insight-to-fix'
import { supabase } from '../src/lib/supabase'
import { DEAD_INSIGHT_COLLECTOR_URL } from './setup/no-live-supabase'

// On the Studio, Mission Control serves the live insight-to-fix collector on :3000, the
// client's non-production default. From Sep to 3 Dec 2026 every `npm test` run posted fake
// checkout_failed events for guest@example.com into it, because loopback is allowed in tests.
const LIVE_COLLECTOR_PORT = '3000'

function recordFetches() {
  const urls: string[] = []
  const guardedFetch = globalThis.fetch
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    urls.push(input instanceof Request ? input.url : String(input))
    return guardedFetch(input, init)
  }) as typeof fetch
  return { urls, restore: () => { globalThis.fetch = guardedFetch } }
}

test('npm test points the insight collector away from Mission Control', () => {
  const url = process.env.INSIGHT_TO_FIX_COLLECTOR_URL
  assert.ok(url, 'tests/setup/no-live-supabase.ts must set INSIGHT_TO_FIX_COLLECTOR_URL')
  assert.notEqual(new URL(url).port, LIVE_COLLECTOR_PORT, 'tests must never post to the live collector on :3000')
})

test('trackInsightEvent swallows a dead collector instead of failing the caller', async (t) => {
  const saved = process.env.INSIGHT_TO_FIX_COLLECTOR_URL
  process.env.INSIGHT_TO_FIX_COLLECTOR_URL = DEAD_INSIGHT_COLLECTOR_URL
  const warn = t.mock.method(console, 'warn', () => {})
  const fetches = recordFetches()
  try {
    await trackInsightEvent('checkout_failed', {
      route: '/events/checkout',
      email: 'guest@example.com',
      properties: { reason: 'regression_test' },
    })
  } finally {
    fetches.restore()
    process.env.INSIGHT_TO_FIX_COLLECTOR_URL = saved
  }

  assert.deepEqual(fetches.urls, [DEAD_INSIGHT_COLLECTOR_URL])
  assert.equal(warn.mock.callCount(), 1)
  assert.match(String(warn.mock.calls[0].arguments[0]), /\[insight-to-fix\] event skipped/)
})

test('a failing checkout route test sends its insight event nowhere near :3000', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const supabaseAny = supabase as any
  const originalFrom = supabaseAny.from
  supabaseAny.from = () => ({
    select: () => ({ eq: () => ({ gte: async () => ({ count: 0 }) }) }),
    insert: async () => ({ error: null }),
    delete: () => ({ eq: () => ({ lt: async () => ({ error: null }) }) }),
  })
  const fetches = recordFetches()
  try {
    const response = await POST(new Request('https://workshop.mastermindshq.business/api/events/checkout-session', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9' },
      body: JSON.stringify({ slug: '', attendeeName: 'Test Guest', attendeeEmail: 'guest@example.com' }),
    }))
    assert.equal(response.status, 400)
  } finally {
    fetches.restore()
    supabaseAny.from = originalFrom
  }

  assert.deepEqual(fetches.urls, [process.env.INSIGHT_TO_FIX_COLLECTOR_URL])
  for (const url of fetches.urls) assert.notEqual(new URL(url).port, LIVE_COLLECTOR_PORT)
})
