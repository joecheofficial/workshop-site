import { NextResponse, type NextRequest } from 'next/server'
import { LETTER_CODE_RE } from '@/lib/personal-letter'
import { LETTER_EVENT_KINDS, getPersonalLetter, recordLetterEvent, type LetterEventKind } from '@/lib/personal-letter-store'

export const runtime = 'nodejs'

// What a reader did in Joe's letter: opened, read to the end, picked an answer,
// wrote their own words, tapped WhatsApp or Apply for early access. The Lina job
// agents/lina/src/letter-read-alert.js turns warm ones into a Telegram alert.

export async function POST(request: NextRequest) {
  let body: unknown
  try {
    body = JSON.parse(await request.text())
  } catch {
    return NextResponse.json({ error: 'Bad body.' }, { status: 400 })
  }
  const input = (body ?? {}) as { code?: unknown; kind?: unknown; detail?: unknown }
  const code = String(input.code ?? '').trim().toLowerCase()
  const kind = String(input.kind ?? '') as LetterEventKind
  if (!LETTER_CODE_RE.test(code) || !LETTER_EVENT_KINDS.includes(kind)) {
    return NextResponse.json({ error: 'Bad event.' }, { status: 400 })
  }
  const detail = typeof input.detail === 'string' && input.detail.trim() ? input.detail.trim().slice(0, 500) : null

  try {
    const row = await getPersonalLetter(code)
    if (!row) return NextResponse.json({ error: 'Unknown letter.' }, { status: 404 })
    await recordLetterEvent(code, kind, detail)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    console.error('[letter-track] failed', error)
    return NextResponse.json({ error: 'Could not save.' }, { status: 500 })
  }
}
