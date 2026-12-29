import PackPage from '@/components/giveaways/PackPage'
import { freeAiToolJsonLd, freeAiToolPack } from '@/lib/free-ai-tool-pack'

// Carousel "Run your AI team from your phone" (Mon 4 Jan 2027), keyword PHONE, Illy approved 2026-12-29.
// Words live in src/lib/free-ai-tools.ts, shared with the delivery email.
const SLUG = 'free-ai-t3-code'

export default function FreeAiT3CodePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(freeAiToolJsonLd(SLUG)) }} />
      <PackPage slug="free-ai-t3-code" content={freeAiToolPack(SLUG)} />
    </>
  )
}
