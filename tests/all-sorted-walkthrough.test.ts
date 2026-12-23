import assert from 'node:assert/strict'
import test from 'node:test'
import { ALL_SORTED_WALKTHROUGH_PACK, WALKTHROUGH_VIDEO } from '../src/app/giveaways/all-sorted-walkthrough/pack'
import { ALL_SORTED_CALL_OFFER } from '../src/lib/giveaway-offer-all-sorted'
import { websiteGiveawayEmail } from '../src/lib/generic-giveaway-email'
import { packHasAction, validatePackContent } from '../src/lib/pack-page'

test('the SORTED page leads to the All Sorted discovery call, tagged to this gift', () => {
  const c = ALL_SORTED_WALKTHROUGH_PACK
  assert.deepEqual(validatePackContent(c), [])
  assert.equal(c.offer, ALL_SORTED_CALL_OFFER)
  const url = new URL(ALL_SORTED_CALL_OFFER.cta.href)
  assert.equal(url.origin + url.pathname, 'https://book.mastermindshq.business/book/all-sorted-discovery-call')
  assert.equal(url.searchParams.get('utm_campaign'), c.slug)
  assert.doesNotMatch(JSON.stringify(ALL_SORTED_CALL_OFFER), /—/)
})

test('the SORTED page plays the walkthrough on the page, with a still before play', () => {
  const video = ALL_SORTED_WALKTHROUGH_PACK.guide?.sections.find((s) => s.video)?.video
  assert.equal(video?.src, WALKTHROUGH_VIDEO)
  assert.match(video?.poster || '', /^https:\/\/getallsorted\.ai\/.+\.jpg$/)
  // Nothing to copy or download, so the one email ask waits for the end of the page.
  assert.equal(packHasAction(ALL_SORTED_WALKTHROUGH_PACK), false)
})

test('website visitors on the SORTED page get their link by email', () => {
  assert.equal(websiteGiveawayEmail('all-sorted-walkthrough')?.link, 'https://workshop.mastermindshq.business/giveaways/all-sorted-walkthrough')
})
