import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildEventCheckoutRequestBody } from '@/lib/event-registration-flow'
import { SMS_CONSENT_TEXT, SMS_CONSENT_VERSION, isSmsConsent } from '@/lib/sms-consent'
import { buildSmsConsentRow } from '@/lib/sms-consent-db'

const form = readFileSync('src/components/events/EventRegistrationSection.tsx', 'utf8')

test('the wording carries everything the carriers check for', () => {
  for (const part of [/Masterminds HQ/, /Iron Amethyst Holdings, LLC/, /Optional/, /frequency varies/i, /data rates may apply/i, /STOP/, /HELP/]) {
    assert.match(SMS_CONSENT_TEXT, part)
  }
  assert.doesNotMatch(SMS_CONSENT_TEXT, /—/)
})

test('the box starts unticked and is never required', () => {
  assert.match(form, /\[smsConsent, setSmsConsent\] = useState\(false\)/)
  const box = form.slice(form.indexOf('id="sms-consent"'), form.indexOf('id="sms-consent-details"'))
  assert.doesNotMatch(box, /required/)
  assert.match(form, /SMS_TERMS_URL/)
  assert.match(form, /SMS_PRIVACY_URL/)
})

test('only a real tick counts as yes', () => {
  assert.equal(isSmsConsent(true), true)
  for (const value of [false, undefined, null, 'true', 1, 'on']) assert.equal(isSmsConsent(value), false)
})

test('the choice is sent only by forms that show the box', () => {
  const base = { slug: 'x', attendeeName: 'A', attendeeEmail: 'a@example.com' }
  assert.equal('smsConsent' in buildEventCheckoutRequestBody(base), false)
  assert.equal(buildEventCheckoutRequestBody({ ...base, smsConsent: false }).smsConsent, false)
  assert.equal(buildEventCheckoutRequestBody({ ...base, smsConsent: true }).smsConsent, true)
})

test('the record says who, which number, where and the exact words', () => {
  const row = buildSmsConsentRow({ eventSlug: 'class', attendeeEmail: ' A@Example.com ', phone: '+13155550123', pagePath: '/events/class' })
  assert.equal(row.attendee_email, 'a@example.com')
  assert.equal(row.phone, '+13155550123')
  assert.equal(row.page_path, '/events/class')
  assert.equal(row.consent_text, SMS_CONSENT_TEXT)
  assert.equal(row.consent_version, SMS_CONSENT_VERSION)
  assert.equal(row.sender, '+16469069332')
})
