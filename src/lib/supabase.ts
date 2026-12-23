import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | undefined

export function isLoopbackUrl(url: string | undefined): boolean {
  if (!url) return false
  try {
    const { hostname } = new URL(url)
    return hostname === 'localhost' || hostname === '[::1]' || /^127(\.\d{1,3}){3}$/.test(hostname)
  } catch {
    return false
  }
}

// node --test sets NODE_TEST_CONTEXT in each test file's process (or --test is in
// execArgv with --test-isolation=none); `tsx tests/x.test.ts` runs a test file directly.
// None of these are ever true on Vercel.
function isTestRun(): boolean {
  return Boolean(process.env.NODE_TEST_CONTEXT)
    || process.execArgv.some((arg) => arg === '--test' || arg.startsWith('--test='))
    || /\.test\.[cm]?[jt]sx?$/.test(process.argv[1] ?? '')
}

function getClient(): SupabaseClient {
  if (!client) {
    const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL)!
    // The Studio login shell exports the production URL and secret key, so a test
    // that forgets a stub would write to production. Fail closed instead.
    if (isTestRun() && !isLoopbackUrl(url)) {
      throw new Error(
        'Refusing to create a Supabase client for a non-local URL inside a test run. '
        + 'Run tests with `npm test` or `npm run test:file -- <file>` (both load tests/setup/no-live-supabase.ts) '
        + 'and stub supabase.rpc / supabase.from.',
      )
    }
    client = createClient(url, process.env.SUPABASE_SECRET_KEY!)
  }
  return client
}

// Test stubs (`supabase.rpc = fake`) live here and win over the real client.
// Assigning the original back, or deleting the property, restores real behaviour.
const overrides = new Map<PropertyKey, unknown>()

// Created on first use, not on import, so preview builds work without the
// production-only Supabase env vars (only production has them on Vercel).
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    if (overrides.has(prop)) return overrides.get(prop)
    const instance = getClient()
    const value = Reflect.get(instance, prop)
    return typeof value === 'function' ? value.bind(instance) : value
  },
  set(_target, prop, value) {
    overrides.set(prop, value)
    return true
  },
  deleteProperty(_target, prop) {
    overrides.delete(prop)
    return true
  },
})
