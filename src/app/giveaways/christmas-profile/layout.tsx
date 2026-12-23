import type { ReactNode } from 'react'
import type { Metadata } from 'next'

const URL = 'https://workshop.mastermindshq.business/giveaways/christmas-profile'
const TITLE = 'Decorate your Instagram profile for Christmas (the exact prompts)'
const DESC =
  'The exact prompts Joe Che used to climb out of his profile photo, hang fairy lights on his own Instagram profile and open a present. Free, 8 steps, copy and paste.'
const OG = { url: '/giveaways/christmas-profile/og.jpg', width: 1200, height: 630, alt: 'Three frames: Joe Che standing in front of his Instagram profile, decorating it, then opening a present.' }

export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  authors: [{ name: 'Joe Che', url: 'https://www.mastermindshq.business' }],
  robots: { index: true, follow: true },
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESC, url: URL, siteName: 'Masterminds Workshop', type: 'website', locale: 'en_US', images: [OG] },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC, images: [OG.url] },
}

export default function ChristmasProfileLayout({ children }: { children: ReactNode }) {
  return children
}
