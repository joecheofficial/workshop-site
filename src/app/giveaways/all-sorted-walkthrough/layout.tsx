import type { ReactNode } from 'react'
import type { Metadata } from 'next'

const URL = 'https://workshop.mastermindshq.business/giveaways/all-sorted-walkthrough'
const TITLE = 'The System That Runs My Business | Free 8-Minute Walkthrough'
const DESC = 'Joe Che walks you through All Sorted: the second brain and the AI agents behind his own business. Free, 8 minutes, no sign-up.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  authors: [{ name: 'Joe Che', url: 'https://www.mastermindshq.business' }],
  robots: { index: true, follow: true },
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESC, url: URL, siteName: 'Masterminds Workshop', type: 'website', locale: 'en_US' },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC },
}

export default function AllSortedWalkthroughLayout({ children }: { children: ReactNode }) {
  return children
}
