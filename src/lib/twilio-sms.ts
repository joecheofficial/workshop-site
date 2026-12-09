// Sends one text through the registered Twilio Messaging Service (the one that
// holds +1 646-906-9332 and the approved class-updates campaign). Twilio keeps
// the STOP list for the service, so an opted-out number fails here (error
// 21610) instead of getting the text.

export async function sendTwilioSms(input: { to: string; body: string }): Promise<{ sid: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim()
  const authToken = process.env.TWILIO_AUTH_TOKEN?.trim()
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID?.trim()
  if (!accountSid || !authToken || !messagingServiceSid) {
    throw new Error('Twilio is not configured (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_MESSAGING_SERVICE_SID).')
  }
  if (!/^\+1\d{10}$/.test(input.to)) {
    throw new Error('Only US and Canada numbers can get class texts.')
  }

  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ To: input.to, MessagingServiceSid: messagingServiceSid, Body: input.body }),
    signal: AbortSignal.timeout(15000),
  })
  const payload = (await response.json().catch(() => ({}))) as { sid?: string; code?: number; message?: string }
  if (!response.ok || !payload.sid) {
    throw new Error(`Twilio ${response.status}${payload.code ? ` (${payload.code})` : ''}: ${payload.message ?? 'send failed'}`)
  }
  return { sid: payload.sid }
}
