import assert from 'node:assert/strict'
import test from 'node:test'

import {
  DEFAULT_WA_TARGET,
  FALLBACK_LINES,
  LETTER_CODE_RE,
  WA_TARGETS,
  buildLetterView,
  fillLetterCode,
  letterFirstName,
  linksNeedLetterCode,
  newLetterCode,
  renderLetterHtml,
  renderNotFoundHtml,
  buildPublicLetterView,
  PUBLIC_LETTER_CODE,
  type PersonalLetterRow,
} from '../src/lib/personal-letter'
import { personalLetterLinks } from '../src/lib/event-confirmation-email'

const row = (extra: Partial<PersonalLetterRow> = {}): PersonalLetterRow => ({
  code: 'abc234xyz9',
  event_slug: 'make-ai-sound-exactly-like-you',
  attendee_email: 'ann@x.com',
  line_came: 'When you signed up, you told us you want AI to help with your newsletter.',
  line_missed: 'When you signed up, you told us you want AI to help with your newsletter. The recording is waiting.',
  line_source: 'words',
  line_status: 'approved',
  wa_target: null,
  ...extra,
})

test('letter codes are random, link-safe and carry no name', () => {
  const codes = new Set(Array.from({ length: 200 }, () => newLetterCode()))
  assert.equal(codes.size, 200)
  for (const c of codes) {
    assert.match(c, LETTER_CODE_RE)
    assert.doesNotMatch(c, /[01ilo]/)
  }
})

test('the {letter_code} placeholder is filled per reader', () => {
  assert.equal(fillLetterCode('https://w.example/letter/{letter_code}', 'abc'), 'https://w.example/letter/abc')
  assert.equal(linksNeedLetterCode({ a: 'https://x/{letter_code}' }), true)
  assert.equal(linksNeedLetterCode({ a: 'https://x/y' }), false)
  assert.equal(linksNeedLetterCode(undefined), false)
})

test('the email link gets the reader code, other letters are untouched, no slug = no send', async () => {
  const links = { 'You can open it here': 'https://workshop.mastermindshq.business/letter/{letter_code}' }
  const got = await personalLetterLinks(links, 'slug', 'Ann@X.com', async (slug, email) => {
    assert.equal(slug, 'slug')
    assert.equal(email, 'Ann@X.com')
    return 'k7m2p9q4rs'
  })
  assert.deepEqual(got, { 'You can open it here': 'https://workshop.mastermindshq.business/letter/k7m2p9q4rs' })
  const plain = { 'Book a call with Joe': 'https://a.mastermindshq.business/voice-f2-book' }
  assert.equal(await personalLetterLinks(plain, 'slug', 'a@x.com', async () => { throw new Error('should not run') }), plain)
  await assert.rejects(personalLetterLinks(links, undefined, 'a@x.com', async () => 'x'), /event slug/)
})

test('first names read naturally', () => {
  assert.equal(letterFirstName('sarah jones'), 'Sarah')
  assert.equal(letterFirstName('MARCO'), 'Marco')
  assert.equal(letterFirstName('McKenzie Lee'), 'McKenzie')
  assert.equal(letterFirstName(''), 'Friend')
  assert.equal(letterFirstName(null), 'Friend')
  assert.equal(letterFirstName('Dr Bobbi Aqua'), 'Bobbi')
  assert.equal(letterFirstName('Dr. Bobbi'), 'Bobbi')
  assert.equal(letterFirstName('AK Ahmed'), 'AK')
  assert.equal(letterFirstName('ark.angus-0k@icloud.com'), 'Friend')
  assert.equal(letterFirstName('Dr'), 'Dr')
})

test('a name set on the check sheet wins over the sign-up name', () => {
  assert.equal(buildLetterView(row({ display_name: 'Angus' }), { attendee_name: 'ark.angus@x.com', attended: true }, { preview: false }).first, 'Angus')
  assert.equal(buildLetterView(row({ display_name: '  ' }), { attendee_name: 'Ann Lee', attended: true }, { preview: false }).first, 'Ann')
})

test('approved lines show to readers, drafts only in the team preview', () => {
  const reg = { attendee_name: 'Ann Lee', attended: true }
  assert.equal(buildLetterView(row(), reg, { preview: false }).line, row().line_came)
  const draft = row({ line_status: 'draft' })
  assert.equal(buildLetterView(draft, reg, { preview: false }).line, FALLBACK_LINES.came)
  assert.equal(buildLetterView(draft, reg, { preview: true }).line, draft.line_came)
  // No line at all (signed up late): warm fallback even in preview.
  assert.equal(buildLetterView(row({ line_came: null, line_missed: null }), reg, { preview: true }).line, FALLBACK_LINES.came)
})

test('came vs missed follows attendance; unknown counts as missed', () => {
  assert.equal(buildLetterView(row(), { attendee_name: 'Ann', attended: true }, { preview: false }).came, true)
  assert.equal(buildLetterView(row(), { attendee_name: 'Ann', attended: false }, { preview: false }).came, false)
  const unknown = buildLetterView(row(), { attendee_name: 'Ann', attended: null }, { preview: false })
  assert.equal(unknown.came, false)
  assert.equal(unknown.line, row().line_missed)
  assert.equal(buildLetterView(row(), null, { preview: false }).first, 'Friend')
})

test('WhatsApp button uses the row phone, else the default', () => {
  assert.equal(buildLetterView(row(), null, { preview: false }).waTarget, DEFAULT_WA_TARGET)
  const joe = renderLetterHtml(buildLetterView(row({ wa_target: 'joe' }), null, { preview: false }))
  assert.match(joe, /https:\/\/wa\.me\/16462092333/)
  assert.match(joe, /It goes straight to my phone/)
  const biz = renderLetterHtml(buildLetterView(row({ wa_target: 'business' }), null, { preview: false }))
  assert.match(biz, /wa\.me\/13158792217/)
  assert.doesNotMatch(biz, /straight to my phone/)
  const illy = renderLetterHtml(buildLetterView(row({ wa_target: 'illy' }), null, { preview: false }))
  assert.match(illy, /wa\.me\/306981216944/)
  assert.match(illy, /Illy reads every message/)
  for (const t of Object.values(WA_TARGETS)) assert.match(t.number, /^\d{10,13}$/)
})

test('the page escapes reader data and keeps the house rules', () => {
  const html = renderLetterHtml(
    buildLetterView(row({ line_came: 'You said <b>"hi"</b> & more' }), { attendee_name: '<script>x</script>', attended: true }, { preview: false }),
  )
  assert.ok(html.startsWith('<!doctype html>'))
  assert.doesNotMatch(html, /<script>x<\/script>/)
  assert.match(html, /&lt;script&gt;x&lt;\/script&gt;/)
  assert.match(html, /You said &lt;b&gt;&quot;hi&quot;&lt;\/b&gt; &amp; more/)
  assert.match(html, /noindex,nofollow/)
  assert.doesNotMatch(html, /—/, 'no em dashes')
  assert.doesNotMatch(html, /Bali|Ubud|Pererenan/, 'no location')
  assert.doesNotMatch(html, /Needs Joe|Joe writes this|team-only|Show sources/, 'no team notes on the live page')
  assert.doesNotMatch(html, /Team preview/)
  assert.match(html, /"preview":false/)
  // Every photo is a file shipped with the site.
  for (const src of html.match(/src="[^"]+"/g) ?? []) assert.match(src, /src="\/letter\/img\/[a-z-]+\.jpg"/)
})

test('the team preview says nothing is saved and turns tracking off', () => {
  const html = renderLetterHtml(buildLetterView(row(), null, { preview: true }))
  assert.match(html, /Team preview: nothing you do here is saved or sent/)
  assert.match(html, /"preview":true/)
})

test('the only door is the application: no booking calendar, WhatsApp to the +1 315 number', () => {
  const html = renderLetterHtml(buildLetterView(row(), { attendee_name: 'Ann', attended: true }, { preview: false }))
  assert.equal(DEFAULT_WA_TARGET, 'business')
  assert.match(html, /wa\.me\/13158792217/)
  assert.match(html, /href="https:\/\/mastermindshq\.business\/voice-apply\?utm_source=voice-class&amp;utm_medium=joe-letter&amp;utm_campaign=voice-class-1dec"[^>]*>Apply for early access<\/a>/)
  assert.doesNotMatch(html, /voice-f2-book|Book a call|Book 15|calendar/i)
  assert.match(html, /track\('apply_click'\)/)
})

test('a bad link gets a friendly page, not an error dump', () => {
  const html = renderNotFoundHtml()
  assert.match(html, /This letter link doesn't look right/)
  assert.match(html, /noindex/)
})

test('the public letter: no name, no personal line, share preview, own tracking code', () => {
  const view = buildPublicLetterView()
  assert.equal(view.code, PUBLIC_LETTER_CODE)
  assert.match(view.code, LETTER_CODE_RE)
  const html = renderLetterHtml(view)
  assert.match(html, /<span class="name">you<\/span>/)
  assert.match(html, /class="salute">Hi there,<\/p>/)
  assert.match(html, /Here&#39;s the story behind why I teach AI at all/)
  assert.doesNotMatch(html, /<mark>/)
  assert.doesNotMatch(html, /stayed with me on the call|We missed you/)
  assert.doesNotMatch(html, /AFTER CLASS/)
  assert.match(html, /og:title" content="A letter from Joe"/)
  assert.match(html, /og:image" content="https:\/\/workshop\.mastermindshq\.business\/letter\/img\/hearts\.jpg"/)
  assert.match(html, /utm_medium=joe-letter-public/)
  assert.match(html, /wa\.me\/13158792217/)
  assert.match(html, /"code":"public"/)
  assert.match(html, /if\(L\.first\) lines\.push/)
  assert.doesNotMatch(html, /—/)
})

test('personal letters keep their own opener and carry no share tags', () => {
  const html = renderLetterHtml(buildLetterView(row(), { attendee_name: 'Ann', attended: true }, { preview: false }))
  assert.match(html, /AFTER CLASS/)
  assert.doesNotMatch(html, /og:title/)
  assert.match(html, /utm_medium=joe-letter&amp;/)
})

test('the 50 line follows the date, so the letter still reads right after the 12 Jan class', async () => {
  const { fiftyLineFor } = await import('../src/lib/personal-letter')
  assert.equal(fiftyLineFor(new Date('2026-12-01T12:00:00Z')), 'In 7 days I turn 50')
  assert.equal(fiftyLineFor(new Date('2026-12-07T12:00:00Z')), 'Tomorrow I turn 50')
  assert.equal(fiftyLineFor(new Date('2026-12-08T12:00:00Z')), 'Today I turn 50')
  assert.equal(fiftyLineFor(new Date('2026-12-20T12:00:00Z')), 'This month I turned 50')
  assert.equal(fiftyLineFor(new Date('2027-01-14T13:00:00Z')), 'In December I turned 50')
})
