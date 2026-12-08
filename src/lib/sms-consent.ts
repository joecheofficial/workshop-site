// The optional text-message choice on class sign-ups (Joe 7 Dec 2026: US texting
// on +1 646-906-9332). Twilio and the carriers review this exact wording, so any
// change needs a new version AND a matching update to the registered campaign.
//
// The registration (A2P 10DLC) covers US numbers only, so the label says so.
//
// Rules it has to keep: starts unticked, never required, names the sender, says
// what is sent, STOP, HELP, message and data rates, links to terms and privacy.

export const SMS_CONSENT_VERSION = '2026-12-08'
export const SMS_CONSENT_SENDER = '+16469069332'
export const SMS_TERMS_URL = 'https://mastermindshq.business/terms'
export const SMS_PRIVACY_URL = 'https://mastermindshq.business/privacy'

export const SMS_CONSENT_LABEL = 'US number? Text me about this class: confirmation, reminders and time changes.'
export const SMS_CONSENT_FINE_PRINT =
  'Optional. Texts come from Masterminds HQ (Iron Amethyst Holdings, LLC). Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help.'

/** What the person agreed to, word for word. Stored on every consent record. */
export const SMS_CONSENT_TEXT = `${SMS_CONSENT_LABEL} ${SMS_CONSENT_FINE_PRINT}`

/** Only a real, deliberate tick counts. Anything else is "no". */
export function isSmsConsent(value: unknown): boolean {
  return value === true
}
