import PackPage from '@/components/giveaways/PackPage'
import { ALL_SORTED_WALKTHROUGH_PACK } from './pack'

// SORTED giveaway: Joe's 8-minute All Sorted walkthrough (Instagram keyword SORTED).
// Email ask and layout live in PackPage; words in ./pack.ts; the end offer in
// src/lib/giveaway-offer-all-sorted.ts.
export default function AllSortedWalkthroughPage() {
  return <PackPage slug="all-sorted-walkthrough" content={ALL_SORTED_WALKTHROUGH_PACK} />
}
