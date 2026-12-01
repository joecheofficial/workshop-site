import { type NextRequest } from 'next/server'
import { LETTER_CODE_RE, buildLetterView, renderLetterHtml, renderNotFoundHtml } from '@/lib/personal-letter'
import { getLetterRegistration, getPersonalLetter } from '@/lib/personal-letter-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Joe's personal after-class letter, one link per reader (src/lib/personal-letter.ts).
// Served as a whole HTML page so it has its own look, not the site chrome.
// ?p=1 = team preview (Illy's check sheet): shows drafted lines, saves nothing.

const HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params
  const code = String(raw || '').trim().toLowerCase()
  if (!LETTER_CODE_RE.test(code)) return new Response(renderNotFoundHtml(), { status: 404, headers: HEADERS })

  try {
    const row = await getPersonalLetter(code)
    if (!row) return new Response(renderNotFoundHtml(), { status: 404, headers: HEADERS })
    const registration = await getLetterRegistration(row.event_slug, row.attendee_email)
    const preview = new URL(request.url).searchParams.get('p') === '1'
    const view = buildLetterView(row, registration, { preview })
    return new Response(renderLetterHtml(view), { status: 200, headers: HEADERS })
  } catch (error) {
    console.error('[letter] render failed', error)
    return new Response(renderNotFoundHtml(), { status: 500, headers: HEADERS })
  }
}
