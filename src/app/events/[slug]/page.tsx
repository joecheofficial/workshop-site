import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import EventPageView from '@/components/events/EventPageView'
import { getPublicImageSize } from '@/lib/image-size'
import { eventPagePath, getEventForPagePath, isQualifyPagePath, resolvePromoCode } from '@/lib/events'
import { getStripePublishableKey } from '@/lib/stripe'

type PageProps = {
  params: Promise<{ slug: string }>
  searchParams: Promise<EventSearchParams>
}

type EventSearchParams = {
  [key: string]: string | string[] | undefined
  promo?: string
  promoCode?: string
  code?: string
  discount?: string
  checkout?: string
  session_id?: string
}

export const dynamic = 'force-dynamic'

function getPromoParam(searchParams: EventSearchParams) {
  return searchParams.promo ?? searchParams.promoCode ?? searchParams.code ?? searchParams.discount ?? null
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const event = getEventForPagePath(slug)

  if (!event) {
    return {
      title: 'Event Not Found',
    }
  }

  const title = event.metadata?.title ?? event.title
  const description = event.metadata?.description ?? event.description
  const { width, height } = getPublicImageSize(event.heroImage)

  return {
    title,
    description,
    // The paid-ads address is for ad clicks only: keep it out of search results.
    ...(isQualifyPagePath(event, slug) ? { robots: { index: false, follow: false } } : {}),
    alternates: { canonical: `https://workshop.mastermindshq.business/events/${eventPagePath(event)}` },
    // Per-event favicon when an event sets one (Joechella uses Joe's face, 2026-11-11).
    ...(event.metadata?.icons ? { icons: event.metadata.icons } : {}),
    openGraph: {
      title,
      description,
      images: [{ url: event.heroImage, width, height, alt: event.heroAlt ?? title }],
    },
    // Without this the root layout's generic "Masterminds Workshop" card is
    // what X and anything else reading twitter:* shows for every event
    // (Illy, 2026-09-23).
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [event.heroImage],
    },
  }
}

export default async function EventDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params
  const query = await searchParams
  const promoParam = getPromoParam(query)
  const event = getEventForPagePath(slug)

  if (!event) {
    notFound()
  }

  // /events/<data slug> of an event with its own page address: forward there, keeping
  // ?ref= / utm / promo so sign-up sources still count.
  const qualify = isQualifyPagePath(event, slug)
  if (!qualify && eventPagePath(event) !== slug) {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(query)) {
      for (const one of Array.isArray(v) ? v : v === undefined ? [] : [v]) qs.append(k, one)
    }
    // A second room's own address opens the shared page on that room's time.
    if (event.roomParam && !qs.has('room')) qs.set('room', event.roomParam)
    const tail = qs.toString()
    redirect(`/events/${eventPagePath(event)}${tail ? `?${tail}` : ''}`)
  }

  const promo = resolvePromoCode(event, promoParam ?? null)
  const publishableKey = getStripePublishableKey()
  const publicEvent = {
    ...event,
    pricing: {
      ...event.pricing,
      promoCodes: undefined,
    },
  }

  return (
    <EventPageView
      event={publicEvent}
      promo={promo}
      publishableKey={publishableKey}
      initialPromoCode={promo?.code ?? null}
      qualify={qualify}
    />
  )
}
