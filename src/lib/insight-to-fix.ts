function getInsightCollectorUrl() {
  if (process.env.INSIGHT_TO_FIX_COLLECTOR_URL) return process.env.INSIGHT_TO_FIX_COLLECTOR_URL
  return process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000/api/insight-to-fix/event'
}

export type InsightCollectorOutcome =
  | { status: 'accepted' | 'not_configured' | 'timeout' | 'network_error' }
  | { status: 'http_error' | 'unverified_response'; httpStatus: number }

let missingConfigReported = false

export async function trackInsightEvent(eventType: string, payload: {
  route: string
  email?: string | null
  contactId?: string | null
  checkoutId?: string | null
  sessionId?: string | null
  properties?: Record<string, unknown>
}): Promise<InsightCollectorOutcome> {
  const collectorUrl = getInsightCollectorUrl()
  if (!collectorUrl) {
    if (!missingConfigReported) {
      console.warn('[insight-to-fix] event skipped: collector not configured')
      missingConfigReported = true
    }
    return { status: 'not_configured' }
  }

  const signal = AbortSignal.timeout(1200)
  try {
    const response = await fetch(collectorUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        project: 'mastermind-workshop',
        event_type: eventType,
        route: payload.route,
        source: 'mastermind-workshop-site',
        email: payload.email || undefined,
        contact_id: payload.contactId || undefined,
        checkout_id: payload.checkoutId || undefined,
        session_id: payload.sessionId || undefined,
        properties: payload.properties || {},
      }),
    })
    if (!response.ok) {
      console.warn('[insight-to-fix] event skipped: collector HTTP status', response.status)
      return { status: 'http_error', httpStatus: response.status }
    }
    // The existing collector returns 201 for accepted events and 202 for a
    // refused route. Other successful HTTP codes establish no event receipt.
    if (response.status !== 201) {
      console.warn('[insight-to-fix] event unverified: collector HTTP status', response.status)
      return { status: 'unverified_response', httpStatus: response.status }
    }
    return { status: 'accepted' }
  } catch (error) {
    // Do not log the exception, URL or payload; they may include private data.
    const timedOut = signal.aborted || (error instanceof Error && error.name === 'TimeoutError')
    console.warn(timedOut ? '[insight-to-fix] event skipped: timeout' : '[insight-to-fix] event skipped: network error')
    return { status: timedOut ? 'timeout' : 'network_error' }
  }
}
