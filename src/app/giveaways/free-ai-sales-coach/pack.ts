import { freeAiToolPack } from '@/lib/free-ai-tool-pack'
import type { PackPageContent } from '@/lib/pack-page'
import { SALES_COACH_PROMPT } from './prompt'

// Adds what makes this gift worth using to the standard setup-notes page: the 3 things it does best
// (each with a line to copy), how to ask well, one example, and the no-install prompt for phones.
// Every example is made up and comes from the kit (GUIDE.html), so the page and the download agree.
// Lines, not tables: most visitors are on a phone, where a 3-column table hides the coach's answer.
const versus = (they: string, easy: string, coach: string) => [`They write: ${they}`, `Easy to send: ${easy}`, `Your coach writes: ${coach}`]
// Same file as toolUrl, but on this site, so the button also works on a preview.
const ZIP = '/downloads/sales-coach.zip'

export function salesCoachPack(base: PackPageContent): PackPageContent {
  return {
    ...base,
    hero: {
      ...base.hero,
      title: 'Here is your Sales Coach.',
      free: 'It is free.',
      button: { label: 'Get the Sales Coach', meta: 'phone or computer · on this page', target: 'get' },
    },
    jumps: [
      { target: 'use', label: 'On your phone?', text: 'Copy one prompt into Claude. Nothing to install.' },
      { target: 'guide', label: 'What it does best', text: 'Three moments to use it, with a line to copy for each.' },
      { target: 'stuck', label: 'Get unstuck', text: 'The usual problems, and the fix for each.' },
    ],
    get: {
      ...base.get!,
      note: {
        lead: 'The download is for a computer. A free Claude account is fine. On your phone, or in a hurry?',
        link: { label: 'Use the no-install version.', target: 'use' },
      },
      primary: { label: base.get!.primary!.label, meta: 'zip · for a computer', href: ZIP, download: 'sales-coach.zip' },
    },
    guide: {
      eyebrow: 'How to use it',
      heading: 'What it does best, and how to set it up',
      intro: 'Start with these three. They are the moments when the right words matter most.',
      sections: [
        {
          title: '1. The stuck reply',
          text: "Too expensive. Not now. I'll do it myself. I have to ask my partner. Or they just went quiet. You get the words to send, and what to say back to each answer.",
          bullets: versus('"can you do it cheaper?"', '"sure, I can do 20% off"', '"the full day stays at that price. I can do a half day for less. would that cover it?"'),
          prompt: { label: 'Copy this, then add your chat', text: "Use my sales coach. I sell ___ and I'd love this person to ___. Here is the whole chat:" },
        },
        {
          title: '2. Telling you not to sell yet',
          text: '"Cool, maybe one day" is a polite person. It is not a buyer. The coach sees that and gives you one good question. The link can wait.',
          bullets: versus('"thanks, I do the books myself haha, all good"', '"Here\'s my link to book a free call"', '"is it still an evening thing or did it push into your weekends?"'),
          prompt: { label: 'Copy this, then add your chat', text: 'Use my sales coach. Is this person ready, or just being polite? What do I send? Here is the whole chat:' },
        },
        {
          title: '3. Telling you to stop talking',
          text: 'When someone says yes, more words can lose them. The coach gives you one next step. Then you put the phone down.',
          bullets: versus('"we need to sort this. how do we start"', '"So let me explain the 3 packages..."', '"pick a first day here: [your link]"'),
          prompt: { label: 'Copy this, then add your chat', text: 'Use my sales coach. I think they are ready. What is the one thing to send? Here is the whole chat:' },
        },
        {
          title: 'Ask like this and it gets much better',
          text: 'Same coach. The difference is what you give it.',
          bullets: [
            'Paste the whole chat, from the first hello. Not only the last message.',
            'Say what you want next: "I\'d love her to book the Thursday class." Not only "What do I say?"',
            'Give it 2 or 3 messages you wrote yourself, so it knows how you write.',
            'Come back and tell it "she booked" or "she said no". It learns what works for you.',
          ],
        },
        {
          title: 'Three more jobs it can do',
          bullets: [
            'Check your message: "Use my sales coach. Check this message before I send it. Here is the chat and my message:"',
            'Get ready for a call: "Use my sales coach. I have a sales call tomorrow. Get me ready. Here is our chat so far:"',
            'Learn from a lost one: "Use my sales coach. I lost this one. Show me the exact message where it went wrong:"',
          ],
        },
        ...base.guide!.sections.map((s) => (s.links ? { ...s, links: s.links.map((l) => (l.href.endsWith(ZIP) ? { ...l, href: ZIP, download: 'sales-coach.zip' } : l)) } : s)),
      ],
    },
    inside: {
      heading: 'Two coaches read every chat',
      example: {
        kind: 'chat',
        title: 'Sales Coach',
        label: 'Example: a wedding photographer pastes a chat where the couple says the price is more than they thought. The coach writes a two-line reply and explains why.',
        messages: [
          { from: 'me', text: 'Use my sales coach. I shoot weddings. Elle asked my full day price, I said 2,800, and she wrote: "oh ok. that\'s more than we thought, let us think about it"' },
          {
            from: 'ai',
            text: 'Send this:',
            list: [
              { line: "that's fair, it's a big part of a wedding budget", contact: 'You agree first. No discount.' },
              { line: 'which part would you hate not to have photos of?', contact: 'One easy question about her day.' },
            ],
          },
        ],
        note: 'Made-up example, shortened. You read it and send it yourself.',
      },
      words: {
        heading: 'Who does what',
        items: [
          { word: 'The Reader', text: 'Works out how warm this person is, what they really told you, and what you do not know yet. Stops you from selling too early.' },
          { word: 'The Closer', text: 'Finds the one thing holding them back and the words that answer it. Stops you from being too shy to ask.' },
          { word: 'They disagree', text: 'Sometimes they do. It tells you who won and why. Read that line, it teaches you the most.' },
        ],
      },
      files: {
        heading: 'What is in the download',
        items: [
          { name: 'GUIDE.html', text: 'Everything on one page, with pictures. Open it first.' },
          { name: 'START-HERE-PROMPT.md', text: 'The no-install version. Same text as the card below.' },
          { name: 'SKILL.md and references/', text: 'The coach itself: the two coaches, 14 stuck replies and 6 worked examples.' },
          { name: 'scripts/reply_check.py', text: 'Checks each message for pushy lines, long messages and too many questions.' },
          { name: 'README.md', text: 'Setup in plain words.' },
        ],
      },
    },
    use: {
      heading: 'No install: copy it into Claude',
      intro: 'Works on your phone. Tap Copy, open Claude, paste it into a new chat and send. Then paste the chat with your customer.',
      cards: [
        {
          label: 'the short version of both coaches',
          title: 'Sales Coach in one prompt',
          text: 'Take out phone numbers, addresses and last names before you paste a chat. The coach does not need them.',
          prompt: SALES_COACH_PROMPT,
        },
      ],
      openLinks: [{ label: 'Open Claude', href: 'https://claude.ai/new' }],
    },
    bridge: 'You came for the words to send. The next step is a website you built yourself, so you have a good link to send too.',
    emailHeading: 'Want the Sales Coach in your inbox?',
  }
}

/** The finished page content, so the pack page rules in tests/pack-page.test.ts check exactly what renders. */
export const SALES_COACH_PACK = salesCoachPack(freeAiToolPack('free-ai-sales-coach'))
