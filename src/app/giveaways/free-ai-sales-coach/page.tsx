import PackPage from '@/components/giveaways/PackPage'
import { freeAiToolJsonLd, freeAiToolPack } from '@/lib/free-ai-tool-pack'
import { salesCoachPack } from './pack'

// Sales Coach giveaway, keyword CLOSE (Illy 8 Dec 2026: "package it for others to use too + make it clear
// how to use it on its highest strong points and what it does well").
// Setup words live in src/lib/free-ai-tools.ts (shared with the delivery email). The strong points,
// the example and the no-install prompt card are added in ./pack.ts.
// Kit source: workspace agents/sales-coach/giveaway (make-zip.sh builds public/downloads/sales-coach.zip).
const SLUG = 'free-ai-sales-coach'

export default function FreeAiSalesCoachPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(freeAiToolJsonLd(SLUG)) }} />
      <PackPage slug="free-ai-sales-coach" content={salesCoachPack(freeAiToolPack(SLUG))} />
    </>
  )
}
