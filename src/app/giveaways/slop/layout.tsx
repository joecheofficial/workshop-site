import type { ReactNode } from 'react'
import type { Metadata } from 'next'

const URL = 'https://workshop.mastermindshq.business/giveaways/slop'
const TITLE = 'How to Make AI Sound Like You | Free Prompts'
const DESC = 'Two free prompts from Joe Che. One learns how you write, the other strips the AI slop out of any draft. Works in ChatGPT, Claude and Gemini.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  keywords: ['make AI sound like you', 'AI slop', 'voice profile prompt', 'humanize AI writing', 'ChatGPT custom instructions', 'Claude writing style', 'Joe Che'],
  authors: [{ name: 'Joe Che', url: 'https://www.mastermindshq.business' }],
  robots: { index: true, follow: true },
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESC, url: URL, siteName: 'Masterminds Workshop', type: 'website', locale: 'en_US' },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC, creator: '@joecheuk' },
}

export default function SlopLayout({ children }: { children: ReactNode }) {
  return children
}
