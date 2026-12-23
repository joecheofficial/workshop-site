import crypto from 'crypto'
import { META_PIXEL_IDS } from '@/lib/meta-consent'

/*
 * Server-side Meta Conversions API for free class sign-ups (Illy, 11 Dec 2026,
 * before the 1 Jan 12 Jan-class ads launch). The browser pixel loses sign-ups to
 * ad blockers and iPhone privacy, so the server sends the same
 * CompleteRegistration with the same event_id and Meta keeps one of the two.
 *
 * Same pixels and token names as mhq-homepage's lib/meta-event-delivery.ts:
 * META_CAPI_ACCESS_TOKEN for the MHQ pixel, META_CAPI_ACCESS_TOKEN_417 for
 * Joe Che's Pixel (the one the ad campaigns optimise on), each falling back to
 * the base token. No token = nothing is sent, so local and test runs stay quiet.
 */

const API_VERSION = 'v25.0'
const TIMEOUT_MS = 5_000

const TOKEN_ENV: Record<string, string> = {
  '1412328130577658': 'META_CAPI_ACCESS_TOKEN',
  '143350696292417': 'META_CAPI_ACCESS_TOKEN_417',
}

export type MetaSignupInput = {
  eventId: string
  eventTitle: string
  eventSlug: string
  email: string
  name?: string
  phoneE164?: string | null
  /** Output of buildMetaCheckoutMetadata: consent state plus fbp/fbc/ua/ip. */
  meta: Record<string, string>
  sourceUrl?: string | null
}

export type MetaSendResult = { sent: false; reason: 'consent' | 'not_configured' | 'error' } | { sent: true; pixels: { id: string; accepted: boolean }[] }

export function newSignupEventId(): string {
  return 'mhq_reg_' + crypto.randomUUID()
}

function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex')
}

function normalizedName(value: string): string {
  // Meta: lowercase, no accents or punctuation; non-Latin letters (Greek, Cyrillic) are kept.
  return value.trim().toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}]/gu, '')
}

export function mayTrackServerSide(meta: Record<string, string>): boolean {
  return meta.meta_consent === 'granted' || meta.meta_consent === 'not_required'
}

function safeSourceUrl(value: string | null | undefined, slug: string): string {
  const fallback = `https://workshop.mastermindshq.business/events/${encodeURIComponent(slug)}`
  if (!value) return fallback
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || !(url.hostname === 'mastermindshq.business' || url.hostname.endsWith('.mastermindshq.business'))) return fallback
    url.search = ''
    url.hash = ''
    return url.toString()
  } catch {
    return fallback
  }
}

export function buildCompleteRegistrationEvent(input: MetaSignupInput, now = Date.now()): Record<string, unknown> {
  const userData: Record<string, unknown> = { em: [sha256(input.email.trim().toLowerCase())] }
  const digits = input.phoneE164?.replace(/\D/g, '')
  if (digits && digits.length >= 7) userData.ph = [sha256(digits)]
  const parts = (input.name ?? '').trim().split(/\s+/).filter(Boolean)
  const first = parts[0] ? normalizedName(parts[0]) : ''
  const last = parts.length > 1 ? normalizedName(parts[parts.length - 1]) : ''
  if (first) userData.fn = [sha256(first)]
  if (last) userData.ln = [sha256(last)]
  if (input.meta.meta_ip) userData.client_ip_address = input.meta.meta_ip
  if (input.meta.meta_ua) userData.client_user_agent = input.meta.meta_ua
  if (input.meta.meta_fbp) userData.fbp = input.meta.meta_fbp
  if (input.meta.meta_fbc) userData.fbc = input.meta.meta_fbc
  return {
    event_name: 'CompleteRegistration',
    event_time: Math.floor(now / 1000),
    event_id: input.eventId,
    event_source_url: safeSourceUrl(input.sourceUrl, input.eventSlug),
    action_source: 'website',
    user_data: userData,
    custom_data: { content_name: input.eventTitle, value: 0, currency: 'USD', status: 'free' },
  }
}

async function postToPixel(pixelId: string, token: string, event: Record<string, unknown>, testEventCode?: string): Promise<boolean> {
  try {
    const response = await fetch(`https://graph.facebook.com/${API_VERSION}/${pixelId}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: [event], ...(testEventCode ? { test_event_code: testEventCode } : {}) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const data = await response.json().catch(() => undefined) as { events_received?: unknown } | undefined
    return response.ok && typeof data?.events_received === 'number' && data.events_received > 0
  } catch {
    return false
  }
}

/** Never throws: tracking must not touch a sign-up. */
export async function sendSignupToMeta(input: MetaSignupInput, options?: { testEventCode?: string }): Promise<MetaSendResult> {
  try {
    if (!mayTrackServerSide(input.meta)) return { sent: false, reason: 'consent' }
    // Trimmed: a pasted token can carry a trailing newline, which Meta rejects
    // as "Malformed access token" (found 11 Dec on the copied MHQ token).
    const base = process.env.META_CAPI_ACCESS_TOKEN?.trim()
    const targets = META_PIXEL_IDS
      .map((id) => ({ id, token: process.env[TOKEN_ENV[id]]?.trim() || base }))
      .filter((target): target is { id: (typeof META_PIXEL_IDS)[number]; token: string } => Boolean(target.token))
    if (targets.length === 0) return { sent: false, reason: 'not_configured' }
    const testEventCode = options?.testEventCode && /^TEST\d{3,10}$/.test(options.testEventCode) ? options.testEventCode : undefined
    const event = buildCompleteRegistrationEvent(input)
    const pixels = await Promise.all(targets.map(async ({ id, token }) => ({ id, accepted: await postToPixel(id, token, event, testEventCode) })))
    const refused = pixels.filter((pixel) => !pixel.accepted).map((pixel) => pixel.id)
    if (refused.length) console.error('meta capi: CompleteRegistration not accepted by pixel(s)', refused.join(','))
    return { sent: true, pixels }
  } catch {
    console.error('meta capi: CompleteRegistration send failed')
    return { sent: false, reason: 'error' }
  }
}
