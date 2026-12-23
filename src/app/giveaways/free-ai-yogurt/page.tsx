import PackPage from '@/components/giveaways/PackPage'
import { freeAiToolJsonLd, freeAiToolPack } from '@/lib/free-ai-tool-pack'

// Reel giveaway, keyword NOTETAKER ("Yogurt setup notes"), Joe asked for it 2026-11-30.
// Words live in src/lib/free-ai-tools.ts, shared with the delivery email.
const SLUG = 'free-ai-yogurt'

export default function FreeAiYogurtPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(freeAiToolJsonLd(SLUG)) }} />
      <PackPage slug="free-ai-yogurt" content={freeAiToolPack(SLUG)} />
    </>
  )
}
