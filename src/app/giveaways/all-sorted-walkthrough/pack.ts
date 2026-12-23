import { ALL_SORTED_CALL_OFFER } from '@/lib/giveaway-offer-all-sorted'
import type { PackPageContent } from '@/lib/pack-page'

// SORTED giveaway (reel 2026-W48-1). The gift is Joe's own 8-minute All Sorted
// overview, the same video as "See it in 8 minutes" on getallsorted.ai.
// Times and topics in the list are from that video's own subtitles (8 Dec 2026).
export const WALKTHROUGH_VIDEO = 'https://getallsorted.ai/videos/media/01-overview.mp4'
export const WALKTHROUGH_POSTER = 'https://getallsorted.ai/videos/media/01-overview-poster.jpg'

export const ALL_SORTED_WALKTHROUGH_PACK: PackPageContent = {
  slug: 'all-sorted-walkthrough',
  level: 'builder',
  offer: ALL_SORTED_CALL_OFFER,
  hero: {
    title: 'The system that runs my business.',
    free: 'Free walkthrough.',
    lede:
      'You saw me ask Claude about my class and my leads, and get real answers. This video shows what sits behind it: my second brain and my team of AI agents.',
    button: { label: 'Watch the walkthrough', meta: '8 minutes · plays on this page', target: 'guide' },
    ticks: ['Free', 'No sign-up', 'Plays on your phone'],
  },
  jumps: [
    { target: 'guide', label: 'Watch it', text: '8 minutes, with a list of what is where.' },
    { target: 'stuck', label: 'Questions', text: 'Cost, tech skills and where your data lives.' },
  ],
  guide: {
    eyebrow: 'Watch it',
    heading: 'The whole system in 8 minutes.',
    intro: 'I named it All Sorted. I built it for myself first, and now I install it for other business owners.',
    sections: [
      {
        title: 'The walkthrough',
        video: { src: WALKTHROUGH_VIDEO, poster: WALKTHROUGH_POSTER, caption: 'All Sorted overview with Joe Che · 8 min 6 sec' },
      },
      {
        title: 'Short on time? Jump to your part.',
        bullets: [
          '0:19 The three things to set up, in order',
          '2:50 Sales and clients: your leads in one list, and who to contact today',
          '3:21 Marketing and content: one sentence starts a whole campaign',
          '4:31 Websites: built, and set up so Google and ChatGPT can find them',
          '4:59 Finance: the agent that does my bookkeeping',
          '5:31 Admin: it watches the inboxes and drafts the replies',
          '5:58 The agents that check the system and fix it',
        ],
      },
      {
        title: 'Want to start on your own? Do it in this order.',
        steps: [
          'Get what you know out of your chats and into one place you own. That is your second brain.',
          'Add AI agents that know your business and what you are trying to do.',
          'Connect your team, and give each person access to only what they need.',
        ],
      },
    ],
  },
  stuck: [
    {
      q: 'The video does not play',
      a: 'Try another browser. The same video is also on the All Sorted website, under "See it in 8 minutes".',
    },
    {
      q: 'Do I need to be technical?',
      a: 'You do not need to be a developer, but you should already be using AI. We set the system up with you and train you on your own work.',
    },
    {
      q: 'What does All Sorted cost?',
      a: 'This walkthrough is free. The personal install is $3,499, paid once or on a payment plan with the same total. There is no monthly fee for All Sorted. Your AI plan is paid separately.',
    },
    {
      q: 'Where does my data live?',
      a: 'Your files live on your own computer. When a task uses Claude or ChatGPT, only what that task needs goes to them, under your own account.',
    },
    {
      q: 'I have another question',
      email: 'joe@mastermindshq.business',
      a: 'Tell me what your business does and what you want help with.',
    },
  ],
  bridge: 'The video shows what it does in my business. On the call we look at yours.',
  emailHeading: 'Want the walkthrough link by email too?',
}
