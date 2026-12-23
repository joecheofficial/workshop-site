import PackPage from '@/components/giveaways/PackPage'
import { CHRISTMAS_PROFILE_PACK } from './pack'

// Christmas profile reel giveaway (Instagram keyword CHRISTMAS, 23 Dec 2026).
// Layout and the end offer live in PackPage; words in ./pack.ts; the prompts,
// word for word, in ./prompts.ts.
export default function ChristmasProfilePage() {
  return <PackPage slug="christmas-profile" content={CHRISTMAS_PROFILE_PACK} />
}
