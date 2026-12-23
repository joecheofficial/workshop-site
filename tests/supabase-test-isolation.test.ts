import assert from 'node:assert/strict'
import https from 'node:https'
import net from 'node:net'
import test from 'node:test'
import tls from 'node:tls'

import { isLoopbackUrl, supabase } from '../src/lib/supabase'
import { LOCAL_SUPABASE_URL } from './setup/no-live-supabase'

// From 12 Nov to 2 Dec 2026 `npm test` wrote seat holds and a registration into the live
// project, because the shell exports its URL and key and stubs no longer reached the client.

test('npm test points Supabase at a local address, never the live project', () => {
  assert.equal(process.env.SUPABASE_URL, LOCAL_SUPABASE_URL)
  assert.ok(
    process.env.NEXT_PUBLIC_SUPABASE_URL === undefined || isLoopbackUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
    'NEXT_PUBLIC_SUPABASE_URL must be unset or local in tests',
  )
  assert.doesNotMatch(process.env.SUPABASE_SECRET_KEY ?? '', /^sb_secret_|^eyJ/)
  assert.equal(process.env.SUPABASE_ACCESS_TOKEN, undefined)
})

test('outbound connections to real hosts are refused', async () => {
  await assert.rejects(fetch('https://vthjaejffmicevfrickp.supabase.invalid/rest/v1/'), /Test network guard/)
  assert.throws(() => https.get('https://network-guard-check.invalid/'), /Test network guard/)
  assert.throws(() => new net.Socket().connect(443, 'network-guard-check.invalid'), /Test network guard/)
  assert.throws(() => net.connect({ host: 'network-guard-check.invalid', port: 443 }), /Test network guard/)
  assert.throws(() => tls.connect(443, { host: 'network-guard-check.invalid' } as tls.ConnectionOptions), /Test network guard/)
  const agent = new https.Agent()
  assert.throws(() => agent.createConnection({ host: 'network-guard-check.invalid', port: 443 }), /Test network guard/)
})

test('loopback connections are still allowed', async () => {
  const server = net.createServer((socket) => socket.end())
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as net.AddressInfo
  await new Promise<void>((resolve, reject) => net.connect(port, '127.0.0.1').on('close', () => resolve()).on('error', reject))
  await new Promise<void>((resolve) => server.close(() => resolve()))
})

test('a stub assigned to the supabase client is what the code calls, and restoring removes it', async () => {
  const supabaseAny = supabase as any
  const originalRpc = supabaseAny.rpc
  const stub = async (name: string) => ({ data: `stubbed ${name}`, error: null })

  supabaseAny.rpc = stub
  assert.equal(supabaseAny.rpc, stub)
  assert.deepEqual(await supabase.rpc('claim_event_capacity_seat'), { data: 'stubbed claim_event_capacity_seat', error: null })

  supabaseAny.rpc = originalRpc
  assert.notEqual(supabaseAny.rpc, stub)

  supabaseAny.from = () => 'stubbed from'
  assert.equal(supabase.from('event_registrations'), 'stubbed from')
  delete supabaseAny.from
  assert.notEqual(supabase.from('event_registrations'), 'stubbed from')
})

test('inside a test run the client refuses a non-local Supabase URL even without the setup file', async () => {
  const saved = { url: process.env.SUPABASE_URL, publicUrl: process.env.NEXT_PUBLIC_SUPABASE_URL }
  process.env.SUPABASE_URL = 'https://network-guard-check.invalid'
  delete process.env.NEXT_PUBLIC_SUPABASE_URL
  try {
    // A fresh module instance, so no client has been created yet.
    const fresh = await import(`../src/lib/supabase.ts?refuse-live=${Date.now()}`)
    assert.throws(() => fresh.supabase.rpc, /Refusing to create a Supabase client for a non-local URL inside a test run/)
  } finally {
    process.env.SUPABASE_URL = saved.url
    if (saved.publicUrl === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL
    else process.env.NEXT_PUBLIC_SUPABASE_URL = saved.publicUrl
  }
})

test('isLoopbackUrl accepts only local addresses', () => {
  for (const url of ['http://127.0.0.1:54321', 'http://localhost:54321', 'http://[::1]:54321']) assert.equal(isLoopbackUrl(url), true, url)
  for (const url of [undefined, '', 'not a url', 'https://vthjaejffmicevfrickp.supabase.co', 'http://127.0.0.1.example.com'])
    assert.equal(isLoopbackUrl(url), false, String(url))
})
