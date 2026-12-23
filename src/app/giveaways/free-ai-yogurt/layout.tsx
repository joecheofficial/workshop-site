import type { ReactNode } from 'react'
import type { Metadata } from 'next'

const URL = 'https://workshop.mastermindshq.business/giveaways/free-ai-yogurt'

export const metadata: Metadata = {
  title: 'Yogurt setup notes: free AI meeting notes, no bot in your call',
  description: 'Free setup notes from Joe Che: Yogurt records, transcribes and summarizes your meetings on your own computer, with no bot in the call, and can hand your notes to Claude. Free and open source, Mac, Windows and Linux.',
  keywords: ['Yogurt', 'free AI tools', 'open source', 'setup notes', 'AI for small business', 'Joe Che', 'AI Business Mastermind'],
  authors: [{ name: 'Joe Che', url: 'https://www.mastermindshq.business' }],
  robots: { index: true, follow: true },
  alternates: { canonical: URL },
  openGraph: {
    title: 'Yogurt setup notes: free AI meeting notes, no bot in your call',
    description: 'It records your call, writes the transcript and summary on your own computer, and answers questions across all your meetings.',
    url: URL,
    siteName: 'Masterminds Workshop',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Yogurt setup notes: free AI meeting notes, no bot in your call',
    description: 'It records your call, writes the transcript and summary on your own computer, and answers questions across all your meetings.',
    creator: '@joecheuk',
  },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
