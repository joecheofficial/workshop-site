import type { ReactNode } from 'react'
import type { Metadata } from 'next'

const URL = 'https://workshop.mastermindshq.business/giveaways/free-ai-t3-code'

export const metadata: Metadata = {
  title: 'T3 Code setup notes: run your AI team from your phone',
  description: 'Free setup notes from Joe Che: T3 Code is a free, open source app that puts Claude, Codex and Gemini in one place. Set it up on your computer, then run it from your phone. Five steps, with the safe setting first.',
  keywords: ['T3 Code', 'Claude Code on phone', 'Codex on phone', 'T3 Connect', 'free AI tools', 'open source', 'setup notes', 'Joe Che', 'AI Business Mastermind'],
  authors: [{ name: 'Joe Che', url: 'https://www.mastermindshq.business' }],
  robots: { index: true, follow: true },
  alternates: { canonical: URL },
  openGraph: {
    title: 'T3 Code setup notes: run your AI team from your phone',
    description: 'Your computer does the work. Your phone is the remote control. Free app, five steps.',
    url: URL,
    siteName: 'Masterminds Workshop',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'T3 Code setup notes: run your AI team from your phone',
    description: 'Your computer does the work. Your phone is the remote control. Free app, five steps.',
    creator: '@joecheuk',
  },
}

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
