import { randomBytes } from 'crypto'

/**
 * Joe's personal after-class letter (Illy 30 Nov - 1 Dec 2026).
 *
 * An envelope that opens into one long letter from Joe, with real photos that
 * flip over, one personal line written from the reader's own sign-up, a
 * question, and a WhatsApp button with their answer typed in.
 *
 * Each reader has their own link, /letter/<code>, where <code> is random (never
 * a name: Illy's links rule). Rows live in personal_letters (migration 022).
 * The email that carries the link is a plain class letter in events.tsx
 * (key 'a2-letter'); its link holds {letter_code}, which sendScheduledLetter
 * fills per person (ensurePersonalLetterCode).
 *
 * Team prototype with sources and notes: https://claude.ai/artifact/McTbaYzikeKrtD2o22hFQq
 * Design source: projects/mastermind/webinar-brain/class-drafts/2026-12-joe-letter/
 */

export const LETTER_CODE_PLACEHOLDER = '{letter_code}'
export const LETTER_BASE_URL = 'https://workshop.mastermindshq.business/letter/'

const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789' // no 0/o, 1/l/i
export const LETTER_CODE_RE = /^[a-z0-9]{6,16}$/

export function newLetterCode(length = 10): string {
  const bytes = randomBytes(length)
  let out = ''
  for (let i = 0; i < length; i += 1) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length]
  return out
}

export function fillLetterCode(url: string, code: string): string {
  return url.split(LETTER_CODE_PLACEHOLDER).join(encodeURIComponent(code))
}

export function linksNeedLetterCode(links: Record<string, string> | undefined): boolean {
  return Object.values(links ?? {}).some((url) => url.includes(LETTER_CODE_PLACEHOLDER))
}

const TITLES = new Set(['dr', 'mr', 'mrs', 'ms', 'miss', 'prof', 'sir'])

/**
 * First name as the reader typed it. Skips a title (Dr Bobbi -> Bobbi); an
 * all-lowercase or long all-caps name gets a capital first letter (keeps short
 * initials like AK); an email address typed as a name becomes 'Friend'.
 */
export function letterFirstName(attendeeName: string | null | undefined): string {
  const words = (attendeeName || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0 || words.some((w) => w.includes('@'))) return 'Friend'
  const first = words.length > 1 && TITLES.has(words[0].toLowerCase().replace(/\.$/, '')) ? words[1] : words[0]
  if (first === first.toLowerCase() || (first === first.toUpperCase() && first.length > 3)) {
    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase()
  }
  return first
}

export type WaTarget = 'joe' | 'business' | 'illy'

/**
 * Which phone the WhatsApp button opens. Illy 1 Dec 2026: "keep the whatsapp
 * button to the new us number" = Joe's business number +1 315 (run by Illy;
 * people message it first, the safe way to warm a new number). Joe's own phone
 * is for his close friends only. Per-reader override: personal_letters.wa_target.
 */
export const DEFAULT_WA_TARGET: WaTarget = 'business'

export const WA_TARGETS: Record<WaTarget, { number: string; ask: string; button: string }> = {
  joe: {
    number: '16462092333',
    ask: 'If you want to talk about what this could look like for you, message me on WhatsApp. It goes straight to my phone, and your answer comes with it.',
    button: 'Message Joe on WhatsApp',
  },
  business: {
    number: '13158792217',
    ask: 'If you want to talk about what this could look like for you, message me on WhatsApp, and your answer comes with it.',
    button: 'Message Joe on WhatsApp',
  },
  illy: {
    number: '306981216944',
    ask: 'If you want to talk about what this could look like for you, message my team on WhatsApp. Illy reads every message, and your answer comes with it.',
    button: 'Message us on WhatsApp',
  },
}

/** Joe's own lines on turning 50. Empty until Joe writes them; the box only shows when filled. */
export const FIFTY_LINE = ''
/** Only true once Joe has read the final letter; it adds the second sentence of the P.S. */
export const JOE_READ_FINAL = false

/**
 * The class has ONE door: the application (Illy's HARD rule, 1 Dec 2026: "apply
 * for early access", the team reads it and calls the fit ones; never a booking
 * calendar). Tagged utm_medium=joe-letter so letter applications are told apart
 * from the slides QR.
 */
export const APPLY_URL = 'https://mastermindshq.business/voice-apply?utm_source=voice-class&utm_medium=joe-letter&utm_campaign=voice-class-1dec'

export const FALLBACK_LINES = {
  came: 'Thank you for spending that time with me. It means a lot.',
  missed: "Thank you for signing up. The recording is yours whenever you're ready.",
}

export type PersonalLetterRow = {
  code: string
  event_slug: string
  attendee_email: string
  line_came: string | null
  line_missed: string | null
  line_source: string | null
  line_status: 'draft' | 'approved'
  wa_target: WaTarget | null
  display_name?: string | null
}

export type LetterView = {
  code: string
  first: string
  came: boolean
  line: string
  waTarget: WaTarget
  preview: boolean
  /** The public version at /letter (Illy 1 Dec 2026: "make the public version too"): no name, no personal line. */
  isPublic?: boolean
}

/** The public letter's tracking code: a personal_letters row with no sign-up behind it. */
export const PUBLIC_LETTER_CODE = 'public'
export const PUBLIC_LETTER_URL = 'https://workshop.mastermindshq.business/letter'
export const PUBLIC_APPLY_URL = 'https://mastermindshq.business/voice-apply?utm_source=voice-class&utm_medium=joe-letter-public&utm_campaign=voice-class-1dec'
const PUBLIC_OPENER = "Here's the story behind why I teach AI at all, with some photos I don't usually share."

/** One letter for everyone: share it anywhere (Instagram, WhatsApp status, class pages). */
export function buildPublicLetterView(): LetterView {
  return { code: PUBLIC_LETTER_CODE, first: '', came: false, line: '', waTarget: DEFAULT_WA_TARGET, preview: false, isPublic: true }
}

/**
 * Picks what the reader sees. A drafted line shows on the live page only after
 * Illy approved it; preview links (?p=1, for Illy's check sheet) show drafts.
 * attended is only known after class: true = came, anything else = missed.
 */
export function buildLetterView(
  row: PersonalLetterRow,
  registration: { attendee_name: string | null; attended: boolean | null } | null,
  options: { preview: boolean },
): LetterView {
  const came = registration?.attended === true
  const drafted = came ? row.line_came : row.line_missed
  const showDraft = Boolean(drafted) && (row.line_status === 'approved' || options.preview)
  return {
    code: row.code,
    first: row.display_name?.trim() || letterFirstName(registration?.attendee_name),
    came,
    line: showDraft ? String(drafted) : came ? FALLBACK_LINES.came : FALLBACK_LINES.missed,
    waTarget: row.wa_target ?? DEFAULT_WA_TARGET,
    preview: options.preview,
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
}

export function renderNotFoundHtml(): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Letter not found</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f3ebdd;color:#151c2d;font-family:Georgia,serif;padding:24px;text-align:center">
<div><p style="font-size:22px;margin:0 0 10px">This letter link doesn't look right.</p><p style="font-size:17px;margin:0;color:#4f566a">Open it again from Joe's email, or just reply to that email.</p></div></body></html>`
}

/** Joe turns 50 on 8 Dec 2026. The letter is reused after later classes (12 Jan 2027),
 *  so the line follows the date: before, on, and after the birthday. The page script
 *  repeats this with the reader's own clock. */
export function fiftyLineFor(now: Date): string {
  const bday = Date.UTC(2026, 11, 8)
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const days = Math.round((bday - today) / 86400000)
  if (days > 1) return `In ${days} days I turn 50`
  if (days === 1) return 'Tomorrow I turn 50'
  if (days === 0) return 'Today I turn 50'
  if (now.getUTCFullYear() === 2026 && now.getUTCMonth() === 11) return 'This month I turned 50'
  return 'In December I turned 50'
}

const MHQ_SYMBOL = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="mhq-mark" viewBox="0 0 855.644186 867.580077"><g transform="translate(-197.260592,1075.692967) scale(0.100000,-0.100000)" fill="currentColor" stroke="none"><path d="M6165 10750 c-122 -25 -238 -99 -300 -194 -102 -152 -112 -325 -28 -490 38 -76 135 -166 215 -201 l67 -30 1 -1948 0 -1948 60 -80 c34 -43 64 -79 68 -78 4 0 35 36 70 79 l62 79 0 1951 0 1950 27 11 c93 35 193 117 238 193 80 136 89 301 26 441 -37 80 -132 180 -210 219 -91 47 -205 64 -296 46z m170 -269 c134 -60 165 -231 62 -335 -71 -70 -158 -84 -248 -38 -161 81 -148 313 21 381 40 16 122 12 165 -8z"/><path d="M4920 9664 c-172 -46 -304 -180 -340 -345 -7 -32 -11 -93 -8 -140 3 -71 10 -96 41 -160 47 -97 134 -183 231 -224 l66 -29 0 -386 c0 -247 4 -399 11 -425 9 -33 63 -92 330 -360 l319 -321 0 -364 0 -365 132 -132 c72 -73 133 -133 135 -133 2 0 3 240 1 533 -3 492 -4 535 -21 572 -13 26 -127 148 -333 355 l-315 315 2 357 1 356 63 31 c76 38 160 117 199 190 103 191 63 435 -93 572 -116 103 -275 142 -421 103z m211 -267 c148 -78 145 -293 -5 -363 -212 -99 -408 157 -248 322 46 47 84 63 153 64 40 0 69 -7 100 -23z"/><path d="M7343 9665 c-292 -82 -430 -391 -297 -664 37 -74 127 -161 208 -201 l66 -33 0 -361 0 -361 -306 -305 c-234 -233 -312 -317 -330 -355 l-24 -50 0 -530 0 -530 130 130 130 130 0 358 c0 292 3 363 14 385 8 15 152 164 321 332 277 277 307 310 320 354 12 40 15 123 15 425 l0 376 75 38 c170 88 266 257 252 447 -13 183 -125 335 -297 401 -72 28 -205 34 -277 14z m200 -259 c73 -30 121 -104 121 -186 0 -118 -89 -210 -204 -210 -111 0 -210 97 -210 205 0 76 55 160 125 191 39 17 127 18 168 0z"/><path d="M3660 7824 c0 -10 0 -2857 0 -3742 l0 -532 283 2 282 3 5 1470 5 1470 615 -610 c338 -335 788 -782 1000 -992 212 -211 388 -384 392 -385 3 -2 395 382 870 852 474 471 931 921 1013 1000 l150 145 3 -667 c1 -368 4 -668 7 -668 3 0 74 35 158 79 83 43 207 106 275 140 l122 63 0 1184 c0 766 -3 1184 -10 1184 -11 0 -161 -139 -720 -669 -456 -434 -624 -597 -1363 -1329 l-498 -493 -678 668 c-739 729 -916 899 -1878 1806 -18 17 -33 27 -33 21z"/><path d="M9985 6904 c-291 -146 -531 -267 -533 -269 -2 -2 80 -46 182 -99 l185 -96 -108 -168 c-466 -725 -578 -860 -861 -1034 -330 -204 -601 -348 -905 -483 -536 -239 -736 -352 -1394 -788 -319 -212 -505 -349 -802 -593 -453 -371 -552 -445 -749 -564 -579 -347 -1229 -393 -1765 -125 -407 204 -685 558 -776 987 -32 149 -32 401 0 543 59 259 173 474 339 639 134 133 282 222 437 261 116 30 105 3 105 267 l0 231 -48 -7 c-214 -28 -527 -188 -736 -374 -407 -364 -626 -908 -576 -1427 42 -434 210 -807 500 -1109 539 -560 1396 -756 2238 -511 326 94 658 269 939 493 54 43 170 141 258 218 353 307 426 363 721 557 644 423 990 617 1607 901 428 197 491 231 767 415 296 198 431 283 444 278 28 -11 182 -133 236 -187 337 -337 454 -886 291 -1361 -41 -118 -81 -201 -143 -296 -215 -329 -552 -561 -938 -646 -416 -92 -811 -43 -1199 149 -241 119 -471 290 -752 562 -53 50 -103 92 -111 92 -16 0 -351 -219 -383 -251 -20 -20 -20 -20 55 -92 421 -409 571 -524 870 -671 248 -122 496 -200 770 -243 179 -28 542 -25 715 6 459 81 819 263 1120 565 313 313 480 684 516 1144 33 413 -89 857 -329 1191 -84 118 -242 279 -347 356 -44 32 -82 60 -84 61 -2 2 66 114 151 251 85 136 192 310 238 385 l83 138 66 -47 c36 -26 102 -73 145 -105 44 -32 83 -58 88 -58 4 0 8 30 8 68 0 37 3 302 7 590 4 313 3 522 -3 521 -5 0 -247 -119 -539 -265z"/></g></symbol></svg>`

const WA_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3a.5.5 0 0 0 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"/></svg>`

const CSS = `
:root{
  --desk:#f3ebdd;--desk-ink:#151c2d;--desk-muted:#6b6455;--paper:#fffaf1;--paper-edge:#efe3cb;
  --ink:#151c2d;--ink-soft:#4f566a;--midnight:#0b1120;--gold:#d8b56f;--gold-deep:#c99c54;--gold-pale:#f0d7a3;
  --gold-ink:#8a6424;--gold-line:rgba(201,156,84,.45);--hilite:rgba(240,215,163,.85);--wa:#1f8f55;--photo:#fff;
  --shadow:rgba(21,28,45,.16);
  --font-body:"Cormorant Garamond",Georgia,"Times New Roman",serif;
  --font-ui:"Plus Jakarta Sans",system-ui,-apple-system,"Segoe UI",sans-serif;
  --font-hand:"Nanum Pen Script","Bradley Hand","Segoe Print",cursive;
  color-scheme:light;
}
@media (prefers-color-scheme: dark){:root{--desk:#ebe1cf;--desk-muted:#635c4d;--paper:#fcf6ea;--paper-edge:#e8dbc0;--photo:#fbf7ef;--shadow:rgba(21,28,45,.22)}}
*{box-sizing:border-box}
[hidden]{display:none!important}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--desk);color:var(--desk-ink);font-family:var(--font-body);
  padding:0 max(16px,env(safe-area-inset-right,0px)) 48px max(16px,env(safe-area-inset-left,0px))}
button{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--gold-deep);outline-offset:3px;border-radius:4px}
.mhq{display:block}
.preview-bar{position:sticky;top:0;z-index:30;margin:0 calc(-1 * max(16px,env(safe-area-inset-left,0px)));background:var(--midnight);color:var(--gold-pale);font-family:var(--font-ui);font-size:12px;font-weight:600;letter-spacing:.06em;text-align:center;padding:8px 12px}
.desk-top{display:grid;justify-items:center;gap:22px;padding-block:56px 28px;text-align:center}
.kicker{font-family:var(--font-ui);font-weight:600;font-size:11.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--desk-muted);margin:0;transition:opacity .4s ease}
.desk-top.is-open .kicker{opacity:0}
.envelope-wrap{width:min(520px,100%);perspective:1600px}
.envelope{position:relative;width:100%;aspect-ratio:1.62;cursor:pointer;display:block;border-radius:6px}
.env-inner{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .7s cubic-bezier(.3,.7,.2,1)}
.envelope.flipped .env-inner{transform:rotateY(180deg)}
.env-face{position:absolute;inset:0;border-radius:6px;backface-visibility:hidden;-webkit-backface-visibility:hidden;
  background:repeating-linear-gradient(135deg,var(--midnight) 0 16px,var(--paper) 16px 24px,var(--gold) 24px 40px,var(--paper) 40px 48px);
  box-shadow:0 18px 40px var(--shadow),0 2px 6px var(--shadow)}
.env-back{transform:rotateY(180deg);perspective:900px}
.env-paper{position:absolute;inset:10px;background:var(--paper);border-radius:3px}
.env-interior{position:absolute;inset:10px;background:var(--paper-edge);border-radius:3px}
.env-sheet{position:absolute;left:9%;right:9%;top:9%;height:82%;background:#fffdf8;border-radius:2px;z-index:1;box-shadow:0 1px 4px var(--shadow);transition:transform .8s cubic-bezier(.2,.8,.2,1);padding:8% 9%;text-align:left}
.env-sheet span{font-family:var(--font-hand);font-size:clamp(22px,4.6vw,30px);color:var(--ink)}
.env-pocket{position:absolute;inset:10px;z-index:2;filter:drop-shadow(0 -1px 1.5px rgba(21,28,45,.18))}
.env-pocket i{position:absolute;inset:0;background:var(--paper);border-radius:0 0 3px 3px;clip-path:polygon(0 30%,50% 64%,100% 30%,100% 100%,0 100%)}
.env-flap{position:absolute;left:10px;right:10px;top:10px;height:58%;transform-origin:top center;z-index:3;filter:drop-shadow(0 2px 2px rgba(21,28,45,.2));transition:transform .55s ease-in-out,z-index 0s linear .28s}
.env-flap i{position:absolute;inset:0;background:linear-gradient(180deg,var(--paper-edge),var(--paper));clip-path:polygon(0 0,100% 0,50% 100%)}
.env-seal{position:absolute;left:50%;top:calc(10px + 58% - 30px);width:60px;height:60px;margin-left:-30px;border-radius:50%;z-index:4;
  background:radial-gradient(circle at 34% 28%,#f6e2b4,var(--gold) 45%,#a87a35 100%);display:grid;place-items:center;color:var(--midnight);
  box-shadow:0 2px 6px rgba(0,0,0,.3),inset 0 0 0 3px rgba(168,122,53,.35);transition:opacity .25s ease,transform .25s ease}
.env-seal .mhq{width:34px;height:34px}
.envelope.opened .env-flap{transform:rotateX(180deg);z-index:0}
.envelope.opened .env-seal{opacity:0;transform:scale(.5)}
.envelope.out .env-sheet{transform:translateY(-52%)}
.address{position:absolute;left:8%;bottom:11%;text-align:left;color:var(--ink)}
.address .to{font-family:var(--font-ui);font-weight:600;font-size:10.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--ink-soft)}
.address .name{font-family:var(--font-hand);font-size:clamp(36px,8.6vw,56px);line-height:.95;display:block;margin-top:4px}
.address .from{font-family:var(--font-hand);font-size:clamp(19px,3.8vw,25px);color:var(--gold-ink);display:block;margin-top:6px}
.stamp{position:absolute;top:10%;right:7%;width:clamp(56px,15%,80px);aspect-ratio:.84;padding:5px;background:radial-gradient(circle at center,transparent 2.4px,#fff 2.9px) -3.5px -3.5px/7px 7px;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.28))}
.stamp img{width:100%;height:100%;object-fit:cover;display:block;filter:grayscale(1) contrast(1.05) sepia(.25)}
.stamp::after{content:"";position:absolute;inset:5px;border:2px solid var(--gold);pointer-events:none}
.postmark{position:absolute;top:15%;right:calc(7% + clamp(34px,9%,52px));width:clamp(70px,18%,98px);color:var(--ink);opacity:.68;pointer-events:none}
.airmail-tag{position:absolute;left:8%;top:12%;display:flex;align-items:center;gap:7px;font-family:var(--font-ui);font-weight:700;font-size:9.5px;letter-spacing:.22em;color:var(--gold);background:var(--midnight);padding:5px 9px;border-radius:2px}
.airmail-tag .mhq{width:13px;height:13px}
.open-btn{font-family:var(--font-ui);font-weight:700;font-size:12.5px;letter-spacing:.16em;text-transform:uppercase;background:var(--midnight);color:var(--gold-pale);border:1px solid var(--gold-deep);border-radius:999px;padding:14px 24px;cursor:pointer;box-shadow:0 6px 18px rgba(11,17,32,.18)}
.open-btn:hover{color:#fff8eb;border-color:var(--gold)}
.hint{font-size:17px;color:var(--desk-muted);margin:0}
@media (prefers-reduced-motion: reduce){.env-inner,.env-flap,.env-sheet,.env-seal,.kicker{transition:none}}
.story{max-width:700px;margin:24px auto 0}
.sheet{position:relative;background:var(--paper);color:var(--ink);border-radius:3px;box-shadow:0 20px 50px var(--shadow);padding:44px clamp(20px,6vw,64px) 48px;outline:none}
.sheet::before,.sheet::after{content:"";position:absolute;left:0;right:0;height:6px;background:repeating-linear-gradient(135deg,var(--midnight) 0 12px,var(--paper) 12px 18px,var(--gold) 18px 30px,var(--paper) 30px 36px)}
.sheet::before{top:0;border-radius:3px 3px 0 0}
.sheet::after{bottom:0;border-radius:0 0 3px 3px}
.letterhead{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:4px 0 16px;margin:0 0 34px;border-bottom:1px solid var(--gold-line)}
.letterhead .mhq{width:32px;height:32px;color:var(--ink)}
.lh-name{font-family:var(--font-ui);font-weight:700;font-size:11.5px;letter-spacing:.24em;text-transform:uppercase;color:var(--ink)}
.lh-from{margin-left:auto;font-style:italic;font-size:17px;color:var(--gold-ink)}
.screen{position:relative}
.screen + .screen{margin-top:40px}
.screen p{font-size:clamp(19.5px,2.5vw,21.5px);font-weight:500;line-height:1.6;margin:0 0 1em;max-width:62ch}
.note{font-family:var(--font-hand);color:var(--gold-ink);font-size:28px;line-height:1;display:inline-block;margin:0 0 10px;transform:rotate(-2deg);transform-origin:left}
@media (min-width:1040px){.note{position:absolute;right:calc(100% + clamp(20px,6vw,64px) + 22px);top:4px;width:150px;text-align:right;margin:0;transform-origin:right}}
.screen .salute{font-family:var(--font-hand);font-weight:400;font-size:clamp(38px,7vw,48px);line-height:1;margin:0 0 14px}
.personal mark{background:linear-gradient(180deg,transparent 50%,var(--hilite) 50%);color:inherit;padding:0 .1em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.quote{font-style:italic}
.screen .small-hint{font-size:17px;color:var(--ink-soft)}
.fifty{border-left:3px solid var(--gold-deep);padding:2px 0 2px 14px;margin:0 0 1em}
.photos{display:flex;flex-wrap:wrap;gap:22px;justify-content:center;margin:22px 0 24px}
.polaroid{position:relative;border:0;background:transparent;padding:0;cursor:pointer;width:min(260px,100%);perspective:1200px;transform:rotate(var(--tilt,-2deg));transition:transform .25s ease}
.photos.pair .polaroid{width:min(250px,calc(50% - 11px))}
.polaroid.wide{width:min(440px,100%)}
.polaroid:hover{transform:rotate(0deg) translateY(-2px)}
.polaroid .card{position:relative;display:grid;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.polaroid[aria-pressed="true"] .card{transform:rotateY(180deg)}
.polaroid .side{grid-area:1/1;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:var(--photo);padding:10px 10px 0;box-shadow:0 10px 24px var(--shadow),0 1px 3px var(--shadow);border-radius:2px}
.polaroid .side img{display:block;width:100%;height:auto;aspect-ratio:var(--ratio,4/5);object-fit:cover;object-position:var(--pos,center);background:var(--paper-edge)}
.polaroid .cap{display:block;font-family:var(--font-hand);font-size:23px;line-height:1.05;color:var(--ink);padding:10px 4px 14px;text-align:center}
.polaroid .back{transform:rotateY(180deg);display:grid;place-items:center;padding:20px;text-align:center}
.polaroid .back span{font-family:var(--font-hand);font-size:clamp(23px,3.2vw,28px);line-height:1.12;color:var(--ink)}
.polaroid .back em{display:block;font-style:normal;font-family:var(--font-ui);font-weight:700;font-size:9.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--gold-ink);margin-top:14px}
.polaroid::before{content:"";position:absolute;z-index:2;top:-10px;left:50%;width:84px;height:22px;margin-left:-42px;background:rgba(240,215,163,.7);transform:rotate(3deg);box-shadow:0 1px 2px rgba(0,0,0,.08)}
@media (max-width:480px){.photos.pair{gap:14px}.photos.pair .polaroid .cap{font-size:19px}.photos.pair .polaroid .back{padding:12px}.photos.pair .polaroid .back span{font-size:20px}}
.reveal-btn{display:inline-flex;align-items:center;gap:10px;border:1.5px solid var(--ink);background:transparent;color:var(--ink);border-radius:999px;padding:10px 18px;font-family:var(--font-ui);font-weight:700;font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;cursor:pointer;margin:0 0 6px}
.reveal-btn:hover{background:var(--midnight);color:var(--gold-pale)}
.dropped{animation:drop .6s cubic-bezier(.2,.9,.25,1.2)}
@keyframes drop{from{opacity:0;transform:translateY(-30px) rotate(-8deg)}to{opacity:1}}
@media (prefers-reduced-motion: reduce){.polaroid .card{transition:none}.dropped{animation:none}}
.ticket{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;margin:4px 0 6px;padding:14px 18px;border-radius:8px;background:var(--midnight);color:#fff8eb}
.ticket .lab{font-family:var(--font-ui);font-weight:700;font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;color:#b9ae94;display:block}
.ticket .val{font-family:var(--font-ui);font-weight:700;font-size:21px;font-variant-numeric:tabular-nums}
.ticket .val.now{color:var(--gold)}
.ticket .arrow{font-family:var(--font-hand);font-size:32px;color:var(--gold)}
.ticket .what{grid-column:1/-1;font-family:var(--font-ui);font-weight:600;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#b9ae94}
.choices{display:flex;flex-wrap:wrap;gap:10px;margin:2px 0 14px}
.chip{border:1.5px solid var(--ink);background:transparent;color:var(--ink);border-radius:999px;padding:10px 16px;cursor:pointer;font-family:var(--font-ui);font-weight:600;font-size:14.5px}
.chip:hover{border-color:var(--gold-deep)}
.chip[aria-pressed="true"]{background:var(--midnight);color:var(--gold-pale);border-color:var(--midnight)}
.screen .answer{font-family:var(--font-hand);font-weight:400;font-size:29px;line-height:1.1;color:var(--gold-ink);min-height:1.1em}
.field label{display:block;font-family:var(--font-ui);font-weight:700;font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--ink-soft);margin-bottom:6px}
.field textarea{width:100%;min-height:76px;resize:vertical;border:1.5px solid var(--paper-edge);border-radius:8px;background:#fff;color:var(--ink);font-family:var(--font-ui);font-size:16px;line-height:1.45;padding:10px 12px}
.field textarea:focus{border-color:var(--gold-deep);outline:none}
.screen .saved{font-family:var(--font-ui);font-weight:600;font-size:12px;letter-spacing:.04em;color:var(--wa);margin:8px 0 0;min-height:1.2em}
.bubble-wrap{background:#e9efe6;border-radius:12px;padding:14px;margin:4px 0 14px}
.screen .bubble-label{line-height:1.4;font-family:var(--font-ui);font-weight:700;font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#4b5e50;margin:0 0 8px}
.bubble{background:#d9fdd3;color:#1b2a1f;border-radius:10px 10px 2px 10px;padding:10px 12px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:15px;line-height:1.42;white-space:pre-wrap;margin-left:auto;max-width:92%;box-shadow:0 1px 1px rgba(0,0,0,.08)}
.wa-btn{display:flex;align-items:center;justify-content:center;gap:10px;text-decoration:none;background:var(--wa);color:#fff;border-radius:999px;padding:15px 22px;font-family:var(--font-ui);font-weight:700;font-size:13px;letter-spacing:.1em;text-transform:uppercase}
.wa-btn:hover{filter:brightness(1.08)}
.wa-btn svg{width:20px;height:20px;flex:none}
.backups{display:flex;flex-wrap:wrap;gap:6px 18px;margin:14px 0 0;font-family:var(--font-ui);font-size:14.5px;color:var(--ink-soft)}
.backups a{color:var(--ink)}
.signoff{margin-top:30px;display:flex;flex-wrap:wrap;align-items:center;gap:20px 24px}
.signoff .words{flex:1 1 120px}
.screen .signoff .much{margin:0}
.signature{font-family:var(--font-hand);font-size:62px;line-height:.9;color:var(--ink);margin:4px 0 0;transform:rotate(-4deg);transform-origin:left;display:inline-block}
.screen .signoff .full{font-size:18px;color:var(--ink-soft);margin:6px 0 0}
.signoff .polaroid{width:min(190px,48%)}
.signoff .polaroid .cap{font-size:20px}
.signoff .polaroid .back span{font-size:22px}
.ps{margin-top:22px;padding-top:14px;border-top:1px solid var(--gold-line)}
.screen .ps p{font-size:18px}
`

/** Joe's words. Story lines come from his April + September 2026 life updates and his locked numbers. */
export function renderLetterHtml(view: LetterView): string {
  const pub = view.isPublic === true
  const first = escapeHtml(view.first)
  const envelopeName = pub ? 'you' : first
  const greeting = pub ? 'Hi there' : first
  const applyUrl = pub ? PUBLIC_APPLY_URL : APPLY_URL
  const wa = WA_TARGETS[view.waTarget]
  const opener = pub ? PUBLIC_OPENER : view.came
    ? "You stayed with me on the call, thank you. I only had a few minutes for my story, so here's the rest, with some photos I don't usually share."
    : "We missed you on the call. Life happens, and the recording is on its way. I still wanted you to have this: the story behind why I teach this at all, with some photos I don't usually share."
  const ps = JOE_READ_FINAL
    ? 'P.S. Every photo in here is real. The words started in my voice profile, then I read every line myself.'
    : 'P.S. Every photo in here is real.'
  const config = jsonForScript({ code: view.code, first: view.first, wa: wa.number, preview: view.preview })

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#f3ebdd">
<title>A letter from Joe</title>
${pub ? `<meta name="description" content="The story behind why Joe Che teaches AI, with some photos he doesn't usually share.">
<meta property="og:type" content="article">
<meta property="og:title" content="A letter from Joe">
<meta property="og:description" content="The story behind why I teach AI, with some photos I don't usually share.">
<meta property="og:url" content="${PUBLIC_LETTER_URL}">
<meta property="og:image" content="https://workshop.mastermindshq.business/letter/img/hearts.jpg">
<meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Plus+Jakarta+Sans:wght@500;600;700&family=Nanum+Pen+Script&display=swap">
<style>${CSS}</style>
</head>
<body>
${view.preview ? '<div class="preview-bar">Team preview: nothing you do here is saved or sent</div>' : ''}
${MHQ_SYMBOL}
<div class="desk-top" id="top">
  <p class="kicker">You have one letter</p>
  <div class="envelope-wrap">
    <div class="envelope" id="envelope" role="button" tabindex="0" aria-label="Open the letter from Joe">
      <div class="env-inner" aria-hidden="true">
        <div class="env-face env-front">
          <div class="env-paper"></div>
          <span class="airmail-tag"><svg class="mhq"><use href="#mhq-mark"/></svg>BY AIR MAIL</span>
          <div class="address"><span class="to">For</span><span class="name">${envelopeName}</span><span class="from">from Joe</span></div>
          <svg class="postmark" viewBox="0 0 120 120"><defs><path id="pm" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"/></defs><circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1.5"/><text font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="10" letter-spacing="2.4" fill="currentColor"><textPath href="#pm">${pub ? 'FROM JOE · FROM JOE · ' : 'AFTER CLASS · AFTER CLASS · '}</textPath></text><text x="60" y="56" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="700" fill="currentColor">1 DEC</text><text x="60" y="72" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="11" font-weight="700" fill="currentColor">2026</text></svg>
          <span class="stamp"><img src="/letter/img/stamp.jpg" alt=""></span>
        </div>
        <div class="env-face env-back">
          <div class="env-interior"></div>
          <div class="env-sheet"><span>${greeting},</span></div>
          <div class="env-pocket"><i></i></div>
          <div class="env-flap"><i></i></div>
          <span class="env-seal"><svg class="mhq"><use href="#mhq-mark"/></svg></span>
        </div>
      </div>
    </div>
  </div>
  <button class="open-btn" id="openBtn" type="button">Open your letter</button>
  <p class="hint">About three minutes. The photos flip over.</p>
</div>

<div class="story">
  <div class="sheet" id="sheet" tabindex="-1" aria-label="Letter from Joe">
    <header class="letterhead"><svg class="mhq" aria-hidden="true"><use href="#mhq-mark"/></svg><span class="lh-name">Masterminds HQ</span><span class="lh-from">From the desk of Joe Che</span></header>

    <section class="screen">
      <span class="note">${pub ? 'Hello' : '1 Dec'}</span>
      <p class="salute">${greeting},</p>
      <p>${escapeHtml(opener)}</p>
      ${pub ? '' : `<p class="personal"><mark>${escapeHtml(view.line)}</mark></p>`}
      <p class="small-hint">Tap the photos. There are notes on the back 💌</p>
    </section>

    <section class="screen">
      <span class="note">1995 to 2017</span>
      <p>I started my first business in 1995 and started teaching in 1998. For 18 years I ran NYIM Training, the largest software training school in New York City.</p>
      <p>More than 90,000 people learned there, including Wall Street firms, Fortune 5 executives, the CIA, Microsoft, and celebrities like Tyra Banks.</p>
      <div class="photos pair">
        <button class="polaroid" type="button" aria-pressed="false" style="--tilt:-3deg;--ratio:4/5;--pos:center 30%" aria-label="Photo: a NYIM classroom in New York. Tap to read the note on the back.">
          <span class="card"><span class="side front"><img src="/letter/img/nyim.jpg" alt="A bright NYIM Training classroom with students at computers and the NYIM logo on the window" loading="lazy"><span class="cap">NYIM, New York</span></span><span class="side back"><span>18 years. More than 90,000 people learned in rooms like this.<em>NYIM Training</em></span></span></span>
        </button>
        <button class="polaroid" type="button" aria-pressed="false" style="--tilt:2.5deg;--ratio:4/5;--pos:center 40%" aria-label="Photo: Joe teaching on a stage. Tap to read the note on the back.">
          <span class="card"><span class="side front"><img src="/letter/img/stage.jpg" alt="Joe on a small stage in a black shirt, talking to a seated audience" loading="lazy"><span class="cap">the front of the room</span></span><span class="side back"><span>Teaching since 1998.<em>Joe on stage</em></span></span></span>
        </button>
      </div>
    </section>

    <section class="screen">
      <span class="note">This year</span>
      <p>I have level one autism and severe ADHD, so my brain is always looking for more input.</p>
      <p>This year AI gave it more than it could handle. I got addicted, got a bit manic, lost sleep and stopped taking care of myself 🤯</p>
      <p>What brought me back was simple: a new gym, time for myself, and my people.</p>
      <div class="photos">
        <button class="polaroid wide" type="button" aria-pressed="false" style="--tilt:2deg;--ratio:2.17/1" aria-label="Photo: Joe with friends at camp. Tap to read the note on the back.">
          <span class="card"><span class="side front"><img src="/letter/img/burn-camp.jpg" alt="Joe and friends in sunglasses squeezed into a selfie at Burning Man" loading="lazy"><span class="cap">my people, this year</span></span><span class="side back"><span>25 of us, zero drama. The small, close moments carried the most weight 🔥<em>Burning Man 2026</em></span></span></span>
        </button>
      </div>
    </section>

    <section class="screen">
      <span class="note">Last spring</span>
      <p>I wanted to do a training at the Monroe Institute. It was full. I told them I'd sleep in a tent if I had to, then booked my flights anyway 😬</p>
      <p>They wrote back: <span class="quote">"I now have a small room available. It's private, it has no windows."</span> I said yes before I finished reading.</p>
      <button class="reveal-btn" id="roomBtn" type="button" aria-controls="roomPhoto" aria-expanded="false">See the room →</button>
      <div class="photos" id="roomPhoto" hidden>
        <button class="polaroid" type="button" aria-pressed="false" style="--tilt:-2deg;--ratio:4/5" aria-label="Photo: Joe in the windowless room. Tap to read the note on the back.">
          <span class="card"><span class="side front"><img src="/letter/img/closet.jpg" alt="Joe smiling in a tiny storage room full of shelves and boxes" loading="lazy"><span class="cap">home, for a few days</span></span><span class="side back"><span>Yes, it's a closet. Me and my suitcase.<em>Monroe Institute</em></span></span></span>
        </button>
      </div>
      <p>I came home with a lot more trust in the part of me that knew.</p>
    </section>

    <section class="screen">
      <span class="note">Now</span>
      <p>Over 100 people have been through my AI business mastermind. Healers, creatives, coaches. None of them came in as techies. That's the whole point.</p>
      <div class="photos pair">
        <button class="polaroid" type="button" aria-pressed="false" style="--tilt:-2deg;--ratio:4/5;--pos:center 35%" aria-label="Photo: Joe teaching with a microphone. Tap to read the note on the back.">
          <span class="card"><span class="side front"><img src="/letter/img/teaching.jpg" alt="Joe sitting with a microphone, explaining something with his hand raised" loading="lazy"><span class="cap">mastermind day</span></span><span class="side back"><span>Nobody here came in as a techie.<em>Teaching the mastermind</em></span></span></span>
        </button>
        <button class="polaroid" type="button" aria-pressed="false" style="--tilt:2deg;--ratio:4/5" aria-label="Photo: a grid of mastermind members' faces. Tap to read the note on the back.">
          <span class="card"><span class="side front"><img src="/letter/img/members.jpg" alt="A grid of smiling faces of past mastermind members" loading="lazy"><span class="cap">some of the 100+</span></span><span class="side back"><span>Every face here is a real person who did the work.<em>Cohorts 1 to 5</em></span></span></span>
        </button>
      </div>
      <p>Tiyana built AI agents that research and write for her. In her words, they're <span class="quote">"resonating with my voice, with my brand, with my way of thinking."</span></p>
      <div class="ticket" role="group" aria-label="Tiyana's landing pages, before and after">
        <span><span class="lab">Before</span><span class="val">3+ days</span></span>
        <span class="arrow" aria-hidden="true">→</span>
        <span><span class="lab">Now</span><span class="val now">30 min</span></span>
        <span class="what">One landing page · Tiyana Jovic, TI YA RA</span>
      </div>
    </section>

    <section class="screen">
      <span class="note">8 Dec</span>
      <p><span id="fiftyLine">${fiftyLineFor(new Date())}</span> 🎉</p>
      ${FIFTY_LINE ? `<p class="fifty">${escapeHtml(FIFTY_LINE)}</p>` : ''}
      <div class="photos">
        <button class="polaroid" type="button" aria-pressed="false" style="--tilt:2.5deg;--ratio:3/4" aria-label="Photo: Joe and Alla. Tap to read the note on the back.">
          <span class="card"><span class="side front"><img src="/letter/img/alla-joe.jpg" alt="Joe and his partner Alla holding hands under a tall art tower in the desert" loading="lazy"><span class="cap">Alla and me</span></span><span class="side back"><span>This year we made another one-year commitment 💛<em>This year</em></span></span></span>
        </button>
      </div>
    </section>

    <section class="screen">
      <span class="note">Your turn</span>
      <p>Now I'd love to know something about you.</p>
      <p>If AI took one thing off your plate this week, what would you do with the time?</p>
      <div class="choices" role="group" aria-label="Pick one">
        <button class="chip" type="button" aria-pressed="false" data-pick="Get more clients" data-say="getting more clients" data-answer="Love it. Tell me who your dream client is. I'm curious.">Get more clients</button>
        <button class="chip" type="button" aria-pressed="false" data-pick="Time with people I love" data-say="time with the people I love" data-answer="That's my answer too. It's the whole reason I build any of this 💛">Time with people I love</button>
        <button class="chip" type="button" aria-pressed="false" data-pick="Finally make the thing" data-say="finally making the thing I keep putting off" data-answer="Tell me what it is. I want to hear about it.">Finally make the thing</button>
        <button class="chip" type="button" aria-pressed="false" data-pick="Sleep" data-say="sleep" data-answer="Ha. I know that one too well. Rest counts 😴">Sleep</button>
      </div>
      <p class="answer" id="answer" aria-live="polite"></p>
      <div class="field">
        <label for="ownWords">Or tell me in your own words (optional)</label>
        <textarea id="ownWords" maxlength="500" placeholder="I'd finally..."></textarea>
      </div>
      <p class="saved" id="saved" aria-live="polite"></p>
    </section>

    <section class="screen">
      <span class="note">Let's talk</span>
      <p>${escapeHtml(wa.ask)}</p>
      <div class="bubble-wrap">
        <p class="bubble-label">Your message · you can change it before sending</p>
        <div class="bubble" id="bubble">Hi Joe, I read your letter 💌</div>
      </div>
      <a class="wa-btn" id="waBtn" href="https://wa.me/${wa.number}" target="_blank" rel="noopener">${WA_ICON}${escapeHtml(wa.button)}</a>
      <div class="backups">
        <span>Ready to join my next group? <a href="${escapeHtml(applyUrl)}" id="applyLink" target="_blank" rel="noopener">Apply for early access</a></span>
        <span>Or just reply to my email.</span>
      </div>
      <div class="signoff" id="signoff">
        <div class="words">
          <p class="much">Much love,</p>
          <span class="signature" aria-hidden="true">Joe</span>
          <p class="full">Joe Che ❤️</p>
        </div>
        <button class="polaroid" type="button" aria-pressed="false" style="--tilt:3deg;--ratio:4/5" aria-label="Photo: Joe making a heart with his hands. Tap to read the note on the back.">
          <span class="card"><span class="side front"><img src="/letter/img/hearts.jpg" alt="Joe smiling and making a heart shape with his hands" loading="lazy"><span class="cap">back at you</span></span><span class="side back"><span>Thank you for reading all the way down here 💛<em>Joe</em></span></span></span>
        </button>
      </div>
      <div class="ps"><p>${escapeHtml(ps)}</p></div>
    </section>
  </div>
</div>

<script>
(function(){
  var L = ${config};
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sent = {};
  function track(kind, detail){
    if(L.preview) return;
    try{
      var body = JSON.stringify({ code: L.code, kind: kind, detail: detail || null });
      if(navigator.sendBeacon && navigator.sendBeacon('/api/letter/track', new Blob([body], { type: 'application/json' }))) return;
      fetch('/api/letter/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function(){});
    }catch(e){}
  }
  function once(kind, detail){ if(sent[kind]) return; sent[kind] = true; track(kind, detail); }
  once('open');

  var env = document.getElementById('envelope'), openBtn = document.getElementById('openBtn');
  var deskTop = document.getElementById('top'), sheet = document.getElementById('sheet');
  function toLetter(){ sheet.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
  function openLetter(){
    if(env.classList.contains('flipped')){ toLetter(); return; }
    deskTop.classList.add('is-open');
    openBtn.textContent = 'Read it ↓';
    if(reduce){ env.classList.add('flipped','opened','out'); toLetter(); return; }
    env.classList.add('flipped');
    setTimeout(function(){ env.classList.add('opened'); }, 750);
    setTimeout(function(){ env.classList.add('out'); }, 1300);
    setTimeout(toLetter, 2400);
  }
  env.addEventListener('click', openLetter);
  env.addEventListener('keydown', function(e){ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openLetter(); } });
  openBtn.addEventListener('click', openLetter);

  document.querySelectorAll('.polaroid').forEach(function(p){
    p.addEventListener('click', function(){ p.setAttribute('aria-pressed', p.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); });
  });
  var roomBtn = document.getElementById('roomBtn'), room = document.getElementById('roomPhoto');
  roomBtn.addEventListener('click', function(){
    var show = room.hidden; room.hidden = !show;
    roomBtn.setAttribute('aria-expanded', String(show));
    roomBtn.textContent = show ? 'Hide the room' : 'See the room →';
    if(show && !reduce){ var c = room.firstElementChild; c.classList.remove('dropped'); void c.offsetWidth; c.classList.add('dropped'); }
  });

  var pick = '', say = '', own = '', lastWords = '';
  var answer = document.getElementById('answer'), saved = document.getElementById('saved'), ownWords = document.getElementById('ownWords');
  document.querySelectorAll('.chip').forEach(function(c){
    c.addEventListener('click', function(){
      document.querySelectorAll('.chip').forEach(function(o){ o.setAttribute('aria-pressed','false'); });
      c.setAttribute('aria-pressed','true');
      pick = c.getAttribute('data-pick'); say = c.getAttribute('data-say');
      answer.textContent = c.getAttribute('data-answer');
      saved.textContent = 'Saved, thank you 💛';
      track('pick', pick);
      refreshTalk();
    });
  });
  function saveWords(){
    if(own && own !== lastWords){ lastWords = own; track('words', own); saved.textContent = 'Saved, thank you 💛'; }
  }
  ownWords.addEventListener('input', function(){ own = ownWords.value.trim().slice(0, 500); refreshTalk(); });
  ownWords.addEventListener('blur', saveWords);
  function message(){
    var lines = ['Hi Joe, I read your letter 💌'];
    if(say) lines.push("If AI took one thing off my plate, I'd use the time for " + say + '.');
    if(own) lines.push(own);
    if(L.first) lines.push('(' + L.first + ')');
    return lines.join('\\n');
  }
  function refreshTalk(){
    var msg = message();
    document.getElementById('bubble').textContent = msg;
    document.getElementById('waBtn').href = 'https://wa.me/' + L.wa + '?text=' + encodeURIComponent(msg);
  }
  document.getElementById('waBtn').addEventListener('click', function(){
    saveWords();
    track('wa_click', [pick, own].filter(Boolean).join(' | ') || null);
  });
  document.getElementById('applyLink').addEventListener('click', function(){ track('apply_click'); });

  var signoff = document.getElementById('signoff');
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ once('read_end'); io.disconnect(); } });
    }, { threshold: 0.4 });
    io.observe(signoff);
  }

  (function(){
    var now = new Date(), bday = new Date(2026, 11, 8);
    var days = Math.round((bday - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    var line = document.getElementById('fiftyLine');
    if(days > 1) line.textContent = 'In ' + days + ' days I turn 50';
    else if(days === 1) line.textContent = 'Tomorrow I turn 50';
    else if(days === 0) line.textContent = 'Today I turn 50';
    else if(now.getFullYear() === 2026 && now.getMonth() === 11) line.textContent = 'This month I turned 50';
    else line.textContent = 'In December I turned 50';
  })();
  refreshTalk();
})();
</script>
</body>
</html>`
}
