import PackPage from '@/components/giveaways/PackPage'
import { freeAiToolJsonLd, freeAiToolPack } from '@/lib/free-ai-tool-pack'

// W49-1 reel "The 10 best free Claude skills for business owners", keyword SKILLS (2 Dec 2026).
// Replaces the Oct 14 SKILL page (Anthropic's library only) at the same URL.
// Words live in src/lib/free-ai-tools.ts, shared with the delivery email.
const SLUG = 'free-ai-claude-skills'

export default function FreeAiClaudeSkillsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(freeAiToolJsonLd(SLUG)) }} />
      <PackPage slug="free-ai-claude-skills" content={freeAiToolPack(SLUG)} />
    </>
  )
}
