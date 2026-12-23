import type { ReactNode } from 'react'
import type { Metadata } from 'next'

const URL = 'https://workshop.mastermindshq.business/giveaways/free-ai-sales-coach'
const TITLE = 'Sales Coach: a free Claude skill that writes your next message'
const DESC = 'Free from Joe Che. Paste the chat with your customer and two coaches write your next message. For "too expensive", "let me think about it" and gone quiet. You send it yourself.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  keywords: ['Sales Coach', 'Claude skill', 'sales replies', 'let me think about it', 'too expensive', 'free AI tools', 'Joe Che', 'AI Business Mastermind'],
  authors: [{ name: 'Joe Che', url: 'https://www.mastermindshq.business' }],
  robots: { index: true, follow: true },
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESC, url: URL, siteName: 'Masterminds Workshop', type: 'website', locale: 'en_US' },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC, creator: '@joecheuk' },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
