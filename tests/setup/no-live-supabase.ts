// Loaded before every test file by `npm test` and `npm run test:file` (node --import).
//
// The Studio login shell exports the production Supabase URL and secret key, plus live
// Stripe, Resend and Meta keys. From 12 Nov to 2 Dec 2026 un-stubbed tests wrote seat holds
// and a registration into the production project because of it. So every test runs offline:
//   1. Supabase env points at a local address nothing listens on, never a real project.
//   2. The insight-to-fix collector points at a dead local port, never Mission Control.
//   3. Any outbound connection to a non-loopback host throws.
import http from 'node:http'
import https from 'node:https'
import { syncBuiltinESMExports } from 'node:module'
import net from 'node:net'
import tls from 'node:tls'

import { isLoopbackUrl } from '../../src/lib/supabase'

export const LOCAL_SUPABASE_URL = 'http://127.0.0.1:54321'
export const TEST_SUPABASE_KEY = 'test-only-not-a-real-supabase-key'

const KEY_VARS = [
  'SUPABASE_SECRET_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_PUBLISHABLE_KEY',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
]

// A developer pointing SUPABASE_URL at a local Supabase keeps it; anything else is replaced.
if (!isLoopbackUrl(process.env.SUPABASE_URL)) {
  process.env.SUPABASE_URL = LOCAL_SUPABASE_URL
  for (const name of KEY_VARS) {
    if (name === 'SUPABASE_SECRET_KEY' || process.env[name] !== undefined) process.env[name] = TEST_SUPABASE_KEY
  }
  delete process.env.SUPABASE_ACCESS_TOKEN
  delete process.env.SUPABASE_DB_URL
}
if (process.env.NEXT_PUBLIC_SUPABASE_URL !== undefined && !isLoopbackUrl(process.env.NEXT_PUBLIC_SUPABASE_URL)) {
  process.env.NEXT_PUBLIC_SUPABASE_URL = LOCAL_SUPABASE_URL
}

// Outside production, trackInsightEvent (src/lib/insight-to-fix.ts) posts to
// http://localhost:3000, which is Mission Control's live collector on the Studio. Loopback is
// allowed below, so from Sep to 3 Dec 2026 every route test wrote fake checkout_failed events
// for guest@example.com into it. Port 9 (discard) refuses the connection at once, and
// trackInsightEvent swallows the error. A collector URL set on purpose is kept.
export const DEAD_INSIGHT_COLLECTOR_URL = 'http://127.0.0.1:9/'
if (!process.env.INSIGHT_TO_FIX_COLLECTOR_URL) process.env.INSIGHT_TO_FIX_COLLECTOR_URL = DEAD_INSIGHT_COLLECTOR_URL

function isLoopbackHost(host: unknown): boolean {
  // No host means Node's default (localhost); a socket path is local IPC.
  if (typeof host !== 'string' || host === '') return true
  const bare = host.replace(/^\[|\]$/g, '')
  return bare === 'localhost' || bare === '::1' || /^127(\.\d{1,3}){3}$/.test(bare)
}

function refuse(what: string, host: string): never {
  throw new Error(
    `Test network guard (tests/setup/no-live-supabase.ts) blocked ${what} to ${host}. `
    + 'Tests run offline: stub the client (for example supabase.rpc = async () => ...) instead of calling a real service.',
  )
}

const realFetch = globalThis.fetch
globalThis.fetch = async (input: string | URL | Request, init?: RequestInit) => {
  const url = new URL(input instanceof Request ? input.url : String(input))
  if (!isLoopbackHost(url.hostname)) refuse('fetch', url.hostname)
  return realFetch(input, init)
}

function requestHost(args: unknown[]): unknown {
  const [first, second] = args
  const options = (typeof first === 'object' && first !== null && !(first instanceof URL) ? first : second) as
    | { hostname?: string; host?: string }
    | undefined
  const fromOptions = typeof options === 'object' && options !== null ? options.hostname ?? options.host : undefined
  if (fromOptions) return fromOptions
  if (typeof first === 'string') return new URL(first).hostname
  if (first instanceof URL) return first.hostname
  return undefined
}

for (const [name, mod] of [['http', http], ['https', https]] as const) {
  for (const fn of ['request', 'get'] as const) {
    const real = mod[fn] as (...args: unknown[]) => http.ClientRequest
    ;(mod as unknown as Record<string, unknown>)[fn] = (...args: unknown[]) => {
      const host = requestHost(args)
      if (!isLoopbackHost(host)) refuse(`${name}.${fn}`, String(host))
      return real(...args)
    }
  }
}

// Every TCP and TLS connection (net.connect, tls.connect, http agents, undici fetch,
// WebSocket, http2) ends in net.Socket.prototype.connect, so the guard sits there too.
function connectHost(args: unknown[]): unknown {
  const [first, second] = args
  // net.connect() hands Socket#connect its already-normalized argument list as one array.
  if (Array.isArray(first)) return connectHost(first)
  if (typeof first === 'object' && first !== null) {
    const options = first as { host?: string; path?: string }
    return options.path ? undefined : options.host
  }
  if (typeof first === 'number' || (typeof first === 'string' && /^\d+$/.test(first))) {
    if (typeof second === 'string') return second
    if (typeof second === 'object' && second !== null) return (second as { host?: string }).host
    return undefined
  }
  return undefined // a non-numeric string first argument is a socket path
}

const realSocketConnect = net.Socket.prototype.connect as (...args: unknown[]) => net.Socket
;(net.Socket.prototype as unknown as { connect: unknown }).connect = function guardedConnect(this: net.Socket, ...args: unknown[]) {
  const host = connectHost(args)
  if (!isLoopbackHost(host)) refuse(this instanceof tls.TLSSocket ? 'tls connect' : 'net connect', String(host))
  return realSocketConnect.apply(this, args)
}

syncBuiltinESMExports()
