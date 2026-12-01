import { buildPublicLetterView, renderLetterHtml } from '@/lib/personal-letter'

export const runtime = 'nodejs'

// The public version of Joe's letter (Illy 1 Dec 2026: "make the public version too"): one link for
// everyone, no name and no personal line, to share anywhere. Reads are counted under the code 'public'.
// The personal versions live at /letter/<code> (./[code]/route.ts).
export function GET() {
  return new Response(renderLetterHtml(buildPublicLetterView()), {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
}
