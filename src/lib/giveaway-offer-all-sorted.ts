import type { GiveawayOffer } from './giveaway-offers'

// ---------------------------------------------------------------------------
// End offer for the All Sorted walkthrough page (Instagram keyword SORTED,
// reel 2026-W48-1 "My business now runs on Claude"). Illy approved the path on
// 3 Dec 2026: the free gift is Joe's own walkthrough, the one next step is the
// free All Sorted discovery call.
//
// It sits in its own file because the gift is already about this exact product,
// so the page passes the offer itself (PackPageContent.offer) instead of taking
// its level's default. Facts are from the live getallsorted.ai page and the
// booking page, read 8 Dec 2026. Update both when the price or the call changes.
// ---------------------------------------------------------------------------

export const ALL_SORTED_CALL_URL =
  'https://book.mastermindshq.business/book/all-sorted-discovery-call?utm_source=giveaway&utm_medium=pack-page&utm_campaign=all-sorted-walkthrough'

export const ALL_SORTED_CALL_OFFER: GiveawayOffer = {
  id: 'all-sorted-call',
  level: 'builder',
  eyebrow: 'What next · free call · optional',
  name: 'See what it could do in your business.',
  stats: [
    { value: '30', label: 'minute call with me, free' },
    { value: '$3,499', label: 'one time, if you want it installed' },
    { value: '$0', label: 'monthly fee for All Sorted' },
    { value: '1', label: 'computer it lives on: yours' },
  ],
  body:
    'Tell me what you do, which tools you already use and where the work keeps piling up. I will show you how the agents could help and what an install would involve.',
  checks: [
    'Made for people who already use AI and want one connected system for their business.',
    'We install it with you, live, on your own Mac or PC.',
    'Your AI plan (Claude, ChatGPT or another one) is paid separately, to them.',
  ],
  promise: {
    value: 'Free',
    text: 'The call costs nothing. If it is not a fit, I will tell you.',
  },
  cta: { label: 'Book your free call', meta: 'Free · 30 minutes · your time zone', href: ALL_SORTED_CALL_URL },
  photo: { src: '/images/events/joe-che-bio-bw.jpg', alt: 'Joe Che' },
}
