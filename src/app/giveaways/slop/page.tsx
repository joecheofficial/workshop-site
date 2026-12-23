import PackPage from '@/components/giveaways/PackPage'
import { SLOP_PACK } from './pack'

// SLOP giveaway: "How to make AI sound like you" (Instagram keyword SLOP).
// Email ask, layout and the end offer live in PackPage; words in ./pack.ts.

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'How to make AI sound like you',
  description:
    'Two free prompts: one builds your Voice Profile from your own writing, the other removes AI slop from any draft. Works in ChatGPT, Claude and Gemini.',
  author: { '@type': 'Person', name: 'Joe Che', url: 'https://www.mastermindshq.business' },
  publisher: { '@type': 'Organization', name: 'AI Business Mastermind', url: 'https://www.mastermindshq.business' },
  step: [
    { '@type': 'HowToStep', name: 'Build your Voice Profile', text: 'Paste three to five things you wrote yourself into the Voice Profile prompt and run it in any AI chat.', position: 1 },
    { '@type': 'HowToStep', name: 'Run the Slop Filter', text: 'Paste any draft into the Slop Filter prompt. It removes AI patterns and rewrites it in your voice.', position: 2 },
    { '@type': 'HowToStep', name: 'Save your voice', text: 'Put your Voice Profile in ChatGPT custom instructions or a Claude Project so every chat uses it.', position: 3 },
  ],
  totalTime: 'PT10M',
}

export default function SlopPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PackPage slug="slop" content={SLOP_PACK} />
    </>
  )
}
