import { validateTicketNames } from '@/lib/joechella-tickets'
import { buildMetaCheckoutMetadata } from '@/lib/meta-consent'
import { mayTrackServerSide, newSignupEventId, sendSignupToMeta } from '@/lib/meta-capi'
import { NextResponse, after } from 'next/server'
import { createRegistrationProfileToken } from '@/lib/registration-profile-token'
import { getEventBySlug } from '@/lib/events'
import {
  sendAiContentCreationSetupEmail,
  sendAskAnAiExpertWelcomeEmail,
  sendEventConfirmationEmail,
  sendRegistrationBackupAlert,
} from '@/lib/event-confirmation-email'
import { withTimeout } from '@/lib/with-timeout'
import { recoverRegistration } from '@/lib/registration-recovery'
import { inviteAttendeeBestEffort, syncLegacyRegistration } from '@/lib/legacy-event-schedule'
import { createStripeClient, getStripePublishableKey } from '@/lib/stripe'
import {
  getConfirmedCancelToken,
  saveRegistration,
  saveRegistrationIntake,
} from '@/lib/event-registration-db'
import {
  attachCheckoutToEventSeat,
  claimEventSeat,
  confirmEventSeat,
  releaseEventSeat,
  settleAttachedCheckout,
} from '@/lib/event-capacity'
import { UNTAGGED_ACQUISITION_REF } from '@/lib/event-registration-flow'
import { normalizeWhatsappNumber, toE164, validateIntakeFields } from '@/lib/event-intake'
import { isSmsConsent } from '@/lib/sms-consent'
import { saveSmsConsent } from '@/lib/sms-consent-db'
import { QUALIFY_MISSING_ERROR, isScreenedOut, parseQualifyAnswers } from '@/lib/event-qualify'
import { saveQualifyAnswers } from '@/lib/event-qualify-db'
import { toOrigin } from '@/lib/url-utils'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { trackInsightEvent } from '@/lib/insight-to-fix'
import {
  buildEventCheckoutSessionParams,
  resolveCheckoutMode,
  resolveEventCheckoutAmount,
} from '@/lib/event-checkout'
import { toStripeUnitAmount } from '@/lib/stripe-amount'
import { emailProblem } from '@/lib/email-validation'
import { isEventEnded, isEventRegistrationClosed } from '@/lib/event-status'

export const runtime = 'nodejs'

function getBaseUrl(request: Request) {
  const envOrigin = toOrigin(process.env.NEXT_PUBLIC_SITE_URL)
  if (envOrigin) return envOrigin

  const requestOrigin = toOrigin(request.url)
  if (requestOrigin) return requestOrigin

  return 'https://workshop.mastermindshq.business'
}

// Every place a Meta click id (fbclid) can still be seen on the server.
function metaExtraUrls(body: Record<string, unknown>, referrer: string, acquisitionQuery: string): string[] {
  const search = typeof body.search === 'string' ? body.search.trim() : ''
  return [
    search && !search.startsWith('?') ? '?' + search : search,
    referrer,
    acquisitionQuery && !acquisitionQuery.startsWith('?') ? '?' + acquisitionQuery : acquisitionQuery,
  ]
}

export async function POST(request: Request) {
  let seatReservationToRelease: string | null = null
  try {
    const { ok: rateLimitOk } = await checkRateLimit(`checkout:${getClientIp(request)}`, 10, 60)
    if (!rateLimitOk) {
      await trackInsightEvent('checkout_failed', {
        route: '/events/checkout',
        properties: { reason: 'rate_limited' },
      })
      return NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, { status: 429 })
    }

    const body = await request.json()
    const slug = typeof body.slug === 'string' ? body.slug : ''
    let ticketNames: string[] | undefined
    try { ticketNames = validateTicketNames(slug, body.ticketNames) } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid guest names.' }, { status: 400 })
    }
    const attendeeName = typeof body.attendeeName === 'string' ? body.attendeeName.trim() : ''
    const attendeeEmail = typeof body.attendeeEmail === 'string' ? body.attendeeEmail.trim().toLowerCase() : ''
    const promoCode = typeof body.promoCode === 'string' ? body.promoCode.trim() : ''
    const journeyId = typeof body.journeyId === 'string' ? body.journeyId.trim() : ''
    const acquisitionRoute = typeof body.acquisitionRoute === 'string' ? body.acquisitionRoute.trim() : '/events'
    const acquisitionQuery = typeof body.acquisitionQuery === 'string' ? body.acquisitionQuery.trim() : ''
    const referrer = typeof body.referrer === 'string' ? body.referrer.trim() : ''
    const acquisitionRef =
      typeof body.acquisitionRef === 'string' && body.acquisitionRef.trim()
        ? body.acquisitionRef.trim().toLowerCase()
        : UNTAGGED_ACQUISITION_REF
    const rawDonationAmount = typeof body.donationAmount === 'number' ? body.donationAmount : null
    const requestedCheckoutMode = typeof body.checkoutMode === 'string' ? body.checkoutMode.trim() : null
    const whatsappNumber = typeof body.whatsappNumber === 'string' ? body.whatsappNumber.trim() : ''
    const businessContext = typeof body.businessContext === 'string' ? body.businessContext.trim() : ''

    if (!slug || !attendeeName || !attendeeEmail) {
      await trackInsightEvent('checkout_failed', {
        route: '/events/checkout',
        properties: { reason: 'missing_required_fields', slug },
      })
      return NextResponse.json({ error: 'Missing required fields.' }, { status: 400 })
    }

    if (attendeeName.length > 256 || attendeeEmail.length > 256) {
      await trackInsightEvent('checkout_failed', {
        route: '/events/checkout',
        properties: { reason: 'invalid_input_length', slug },
      })
      return NextResponse.json({ error: 'Invalid input.' }, { status: 400 })
    }

    const attendeeEmailProblem = emailProblem(attendeeEmail)
    if (attendeeEmailProblem) {
      await trackInsightEvent('checkout_failed', {
        route: '/events/checkout',
        properties: { reason: 'invalid_email', slug },
      })
      return NextResponse.json({ error: attendeeEmailProblem }, { status: 400 })
    }

    if (
      rawDonationAmount !== null &&
      (!Number.isFinite(rawDonationAmount) || rawDonationAmount < 0 || rawDonationAmount > 99999)
    ) {
      await trackInsightEvent('checkout_failed', {
        route: '/events/checkout',
        email: attendeeEmail,
        properties: { reason: 'invalid_donation_amount', slug },
      })
      return NextResponse.json({ error: 'Invalid donation amount.' }, { status: 400 })
    }

    const event = getEventBySlug(slug)
    if (!event) {
      await trackInsightEvent('checkout_failed', {
        route: '/events/checkout',
        email: attendeeEmail,
        properties: { reason: 'event_not_found', slug },
      })
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 })
    }

    if (isEventEnded(event)) {
      await trackInsightEvent('checkout_failed', {
        route: '/events/checkout',
        email: attendeeEmail,
        properties: { reason: 'event_ended', slug },
      })
      return NextResponse.json({ error: 'This event has ended.' }, { status: 410 })
    }

    if (isEventRegistrationClosed(event)) {
      await trackInsightEvent('checkout_failed', {
        route: '/events/checkout',
        email: attendeeEmail,
        properties: { reason: 'registration_closed', slug },
      })
      return NextResponse.json({ error: 'Registration is now closed for this event.' }, { status: 410 })
    }

    if (
      event.pricing.donationMode &&
      typeof event.pricing.minDonation === 'number' &&
      rawDonationAmount !== null &&
      rawDonationAmount < event.pricing.minDonation
    ) {
      await trackInsightEvent('checkout_failed', {
        route: '/events/checkout',
        email: attendeeEmail,
        properties: {
          reason: 'donation_below_minimum',
          slug,
          donationAmount: rawDonationAmount,
          minDonation: event.pricing.minDonation,
        },
      })
      return NextResponse.json(
        { error: `Donation must be at least ${event.pricing.currencySymbol}${event.pricing.minDonation}.` },
        { status: 400 },
      )
    }

    // Paid-ads address (event.qualifyPath): the three qualifying questions are
    // required, and a "no" to investing is screened out before any seat, email or
    // CRM step. Answers are kept either way (event_qualify_answers), off the
    // critical path. The normal class page sends no `qualify` and is unchanged.
    const fromQualifyPage = Boolean(event.qualifyPath) && acquisitionRoute === `/events/${event.qualifyPath}`
    if (event.qualifyPath && (body.qualify !== undefined || fromQualifyPage)) {
      const answers = parseQualifyAnswers(body.qualify)
      if (!answers) {
        await trackInsightEvent('checkout_failed', {
          route: '/events/checkout',
          email: attendeeEmail,
          properties: { reason: 'invalid_qualify_answers', slug },
        })
        return NextResponse.json({ error: QUALIFY_MISSING_ERROR }, { status: 400 })
      }
      after(() =>
        saveQualifyAnswers({
          eventSlug: slug,
          attendeeName,
          attendeeEmail,
          whatsappNumber: normalizeWhatsappNumber(whatsappNumber) || null,
          answers,
          acquisitionRef,
          pagePath: acquisitionRoute,
        }).catch((qualifyError) => console.error('qualify answers save failed', qualifyError)),
      )
      if (isScreenedOut(answers)) {
        await trackInsightEvent('lead_screened_out', {
          route: acquisitionRoute,
          email: attendeeEmail,
          properties: { slug, acquisition_ref: acquisitionRef, role: answers.role, revenue: answers.revenue },
        })
        return NextResponse.json({ screenedOut: true })
      }
    }

    // Server-side mirror of the form validation. The client checks these too,
    // but the client can be bypassed.
    let intakeSaveError: unknown = null
    const requiresIntake = Boolean(
      event.intakeFields?.whatsappNumber || event.intakeFields?.businessContext,
    )
    if (requiresIntake) {
      const intakeErrors = validateIntakeFields({
        whatsappNumber,
        businessContext,
        businessContextMinLength: event.intakeFields?.businessContextMinLength,
        aiLevelStep: Boolean(event.intakeFields?.aiLevelStep && event.pricing.fullPrice === 0 && !event.pricing.donationMode),
      })
      const firstError = intakeErrors.whatsappNumber || intakeErrors.businessContext
      if (firstError) {
        await trackInsightEvent('checkout_failed', {
          route: '/events/checkout',
          email: attendeeEmail,
          properties: { reason: 'invalid_intake_fields', slug },
        })
        return NextResponse.json({ error: firstError }, { status: 400 })
      }

      // Stored before checkout so a long answer never has to survive Stripe
      // metadata, and so abandoned checkouts still leave us the answers.
      // Bounded: a failure here only blocks PAID checkouts (rethrown below once
      // the amount is known). Free sign-ups carry on and file a backup record.
      try {
        await withTimeout(
          saveRegistrationIntake({
            eventSlug: slug,
            attendeeName,
            attendeeEmail,
            whatsappNumber: normalizeWhatsappNumber(whatsappNumber),
            businessContext,
            acquisitionRef,
          }),
          2500,
          'save registration intake',
        )
      } catch (intakeError) {
        intakeSaveError = intakeError
        console.error('registration intake save failed', intakeError)
      }

      // Only a ticked box leaves a record, and no record means no texts. Runs
      // after the response so it can never slow down or block a sign-up.
      const smsPhone = isSmsConsent(body.smsConsent) ? toE164(whatsappNumber) : null
      if (smsPhone) {
        after(() =>
          saveSmsConsent({ eventSlug: slug, attendeeEmail, phone: smsPhone, pagePath: acquisitionRoute })
            .catch((smsError) => console.error('sms consent save failed', smsError)),
        )
      }
    }

    const { amount, promo } = resolveEventCheckoutAmount({
      event,
      promoCode,
      rawDonationAmount,
    })

    if (!Number.isFinite(amount) || amount < 0) {
      await trackInsightEvent('checkout_failed', {
        route: '/events/checkout',
        email: attendeeEmail,
        properties: { reason: 'invalid_amount', slug },
      })
      return NextResponse.json({ error: 'Invalid amount.' }, { status: 400 })
    }

    const unitAmount = toStripeUnitAmount(amount)
    if (unitAmount === null) {
      await trackInsightEvent('checkout_failed', {
        route: '/events/checkout',
        email: attendeeEmail,
        properties: { reason: 'amount_below_stripe_minimum', slug, amount },
      })
      return NextResponse.json(
        { error: 'Donation amount must be $0 or at least $0.50.' },
        { status: 400 },
      )
    }

    if (intakeSaveError && unitAmount > 0) throw intakeSaveError

    let seatClaim = event.capacityReservation
      ? await claimEventSeat(event, attendeeEmail)
      : null

    if (seatClaim?.status === 'held' && seatClaim.checkoutSessionId) {
      seatClaim = await settleAttachedCheckout(event, attendeeEmail, seatClaim, createStripeClient().checkout.sessions)
    }

    if (seatClaim?.status === 'full') {
      return NextResponse.json(
        {
          code: 'EVENT_CAPACITY_FULL',
          error: 'This dinner is currently full. Please join the waitlist and we will email you if a seat opens.',
        },
        { status: 409 },
      )
    }

    if (seatClaim?.status === 'confirmed') {
      return NextResponse.json({ error: 'You are already registered for this event.' }, { status: 409 })
    }

    if (seatClaim?.status === 'held' && seatClaim.checkoutSessionId) {
      // settleAttachedCheckout always resolves an attached session; reaching
      // here means the fresh claim came back with one, which should be impossible.
      throw new Error('Seat claim still has an attached checkout after settling it.')
    }

    if (seatClaim?.status === 'held') {
      seatReservationToRelease = seatClaim.reservationId
    }

    await trackInsightEvent('lead_acquired', {
        route: acquisitionRoute,
        email: attendeeEmail,
        sessionId: journeyId,
        properties: {
          acquisition_query: acquisitionQuery,
          acquisition_ref: acquisitionRef,
          referrer,
          event_slug: event.slug,
          source: 'event_registration',
        },
      })

    if (ticketNames && unitAmount === 0) {
      return NextResponse.json({ error: 'Named group bookings require a paid ticket.' }, { status: 400 })
    }

    if (unitAmount === 0) {
      const profileToken = event.intakeFields?.aiLevelStep && event.pricing.fullPrice === 0 && !event.pricing.donationMode
        ? createRegistrationProfileToken(slug, attendeeEmail)
        : undefined
      if (seatClaim) {
        await confirmEventSeat(seatClaim.reservationId)
      }

      const syncResult = await syncLegacyRegistration({
        event,
        attendeeName,
        attendeeEmail,
        amount,
        status: 'paid',
      })

      let message = 'Free ticket reserved. No payment needed.'

      // Save registration to Supabase and include cancel token in confirmation email
      let cancelToken: string | undefined
      let saveError: unknown = null
      const registrationInput = {
        eventSlug: slug,
        attendeeName,
        attendeeEmail,
        acquisitionRef,
        amountPaid: amount,
        whatsappNumber: normalizeWhatsappNumber(whatsappNumber) || null,
        businessContext: businessContext || null,
        capacityReservationId: seatClaim?.reservationId,
      }
      // Kept so a slow first insert can still finish in the background below.
      let firstSave: Promise<{ id: string; cancelToken: string }> | null = null
      try {
        firstSave = saveRegistration(registrationInput)
        firstSave.catch(() => {})
        const saved = await withTimeout(
          firstSave,
          // Always the full window. A slow intake save is usually a short DB
          // blip, and cutting this one to 500ms lost real sign-ups (Frank 17 Nov,
          // Kara 19 Nov): once we return, the in-flight insert dies with the function.
          3000,
          'save registration',
        )
        cancelToken = saved.cancelToken
      } catch (regErr) {
        console.error('event registration save error', regErr)
        if (seatClaim) throw regErr
        saveError = regErr
        // A timed-out insert often still lands. Re-check before alerting, so
        // a saved person does not trigger a false "[Backup] Unsaved" email.
        const landedToken = await withTimeout(
          getConfirmedCancelToken(slug, attendeeEmail),
          3000,
          'recheck registration',
        ).catch(() => null)
        if (landedToken) cancelToken = landedToken
      }

      if (saveError && !cancelToken) {
        // Confirmed to the attendee anyway. Never drop them: keep the function
        // alive after the response, let the first insert finish, then retry
        // (re-checking first so nobody is saved twice). Only if every attempt
        // fails, email a backup record they can be re-added from.
        const pendingFirstSave = firstSave
        const failedReason = saveError instanceof Error ? saveError.message : 'unknown error'
        after(async () => {
          const landed = await recoverRegistration({
            firstSave: pendingFirstSave,
            input: registrationInput,
          })
          if (landed) return
          await withTimeout(
            sendRegistrationBackupAlert({
              event,
              attendeeName,
              attendeeEmail,
              whatsappNumber: normalizeWhatsappNumber(whatsappNumber) || null,
              businessContext: businessContext || null,
              acquisitionRef,
              reason: `${failedReason}; background retries also failed`,
            }),
            5000,
            'registration backup alert',
          ).catch((alertErr) => console.error('registration backup alert failed', alertErr))
        })
      }

      seatReservationToRelease = null

      try {
        if (event.slug === 'ask-an-ai-expert') {
          await sendAskAnAiExpertWelcomeEmail({
            event,
            attendeeName,
            attendeeEmail,
          })
        } else {
          await sendEventConfirmationEmail({
            event,
            attendeeName,
            attendeeEmail,
            cancelToken,
            acquisitionRef,
          })
        }
        if (event.slug === 'ai-avatar-content-creation') {
          await sendAiContentCreationSetupEmail({
            attendeeName,
            attendeeEmail,
          })
        }
        await trackInsightEvent('initial_email_sent', {
          route: '/events/checkout',
          email: attendeeEmail,
          sessionId: journeyId,
          properties: { event_slug: event.slug, email_type: 'event_confirmation' },
        })
        await trackInsightEvent('welcome_email_sent', {
          route: '/events/checkout',
          email: attendeeEmail,
          sessionId: journeyId,
          properties: { event_slug: event.slug, email_type: 'event_confirmation' },
        })
        await trackInsightEvent('delivery_completed', {
          route: '/events/checkout',
          email: attendeeEmail,
          sessionId: journeyId,
          properties: { event_slug: event.slug, delivery_type: 'free_event_registration' },
        })
      } catch (error) {
        console.error('event confirmation email error', error)
        message = `${message} Confirmation email failed to send automatically.`
        await trackInsightEvent('initial_email_failed', {
          route: '/events/checkout',
          email: attendeeEmail,
          sessionId: journeyId,
          properties: { event_slug: event.slug, reason: 'confirmation_email_failed' },
        })
      }

      // Send a real Google Calendar invite so the event lands in their own
      // calendar. Best effort: never let this fail a completed registration.
      // Shared with the paid path via inviteAttendeeBestEffort, so free and
      // paid registrants always get the same invite.
      const calendarInviteStatus = await withTimeout(
        inviteAttendeeBestEffort(event, attendeeEmail, attendeeName),
        6000,
        'calendar invite',
      ).catch(() => 'failed' as const)

      await trackInsightEvent('checkout_completed', {
        route: '/events/checkout',
        email: attendeeEmail,
        sessionId: journeyId,
        properties: {
          event_slug: event.slug,
          free_checkout: true,
          calendar_invite: calendarInviteStatus,
          amount,
          sync_status: syncResult.status,
          confirmation_email_warning: message !== 'Free ticket reserved. No payment needed.',
        },
      })

      // Server-side copy of the browser's CompleteRegistration (Meta Conversions
      // API). Same event id in both, so Meta counts the sign-up once. Sent after
      // the response, and only when the visitor's consent allows tracking.
      let metaEventId: string | undefined
      try {
        const meta = buildMetaCheckoutMetadata(request, { extraUrls: metaExtraUrls(body, referrer, acquisitionQuery) })
        if (mayTrackServerSide(meta)) {
          metaEventId = newSignupEventId()
          const signup = {
            eventId: metaEventId,
            eventTitle: event.title,
            eventSlug: event.slug,
            email: attendeeEmail,
            name: attendeeName,
            phoneE164: whatsappNumber ? toE164(whatsappNumber) : null,
            meta,
            sourceUrl: request.headers.get('referer'),
          }
          after(() => sendSignupToMeta(signup).then(() => undefined))
        }
      } catch { /* Tracking must never block a sign-up. */ }

      return NextResponse.json({
        completed: true,
        ...(profileToken ? { profileToken } : {}),
        ...(metaEventId ? { metaEventId } : {}),
        freeCheckout: true,
        appliedPromoCode: promo?.code ?? null,
        amount,
        message,
        syncStatus: syncResult.status,
      })
    }

    const stripe = createStripeClient()
    const baseUrl = getBaseUrl(request)
    const publishableKey = getStripePublishableKey()
    const embeddedCheckoutEnabled = process.env.EVENTS_EMBEDDED_CHECKOUT === '1' && Boolean(publishableKey)
    const checkoutMode = resolveCheckoutMode(requestedCheckoutMode, embeddedCheckoutEnabled)
    const seatReservation = seatClaim
      ? {
          reservationId: seatClaim.reservationId,
          // Stripe requires at least 30 minutes from session creation. The
          // reservation itself has a one-minute settlement buffer beyond this
          // customer-facing checkout window.
          expiresAtUnix: Math.ceil((Date.now() + (30 * 60 + 15) * 1000) / 1000),
        }
      : undefined

    let metaMetadata: Record<string, string> = {}
    try {
      metaMetadata = buildMetaCheckoutMetadata(request, { extraUrls: metaExtraUrls(body, referrer, acquisitionQuery) })
    } catch { /* Metadata must never block checkout. */ }

    const session = await stripe.checkout.sessions.create(
      buildEventCheckoutSessionParams({
        event,
        attendeeName,
        attendeeEmail,
        amount,
        promo,
        baseUrl,
        mode: checkoutMode,
        seatReservation,
        metaMetadata,
        ticketNames,
      }),
    )

    if (seatClaim) {
      try {
        await attachCheckoutToEventSeat(seatClaim.reservationId, session.id)
      } catch (error) {
        await stripe.checkout.sessions.expire(session.id).catch(() => undefined)
        throw error
      }
      seatReservationToRelease = null
    }

    await trackInsightEvent('checkout_session_created', {
      route: '/events/checkout',
      email: attendeeEmail,
      checkoutId: session.id,
      sessionId: journeyId,
      properties: {
        event_slug: event.slug,
        amount,
        applied_promo_code: promo?.code ?? null,
        checkout_mode: checkoutMode,
      },
    })

    return NextResponse.json({
      clientSecret: session.client_secret,
      checkoutUrl: session.url,
      sessionId: session.id,
      completed: false,
      appliedPromoCode: promo?.code ?? null,
      amount: amount * (ticketNames?.length ?? 1),
      unitAmount: amount,
      checkoutMode,
    })
  } catch (error) {
    if (seatReservationToRelease) {
      await releaseEventSeat(seatReservationToRelease).catch((releaseError) => {
        console.error('event seat release after checkout error', releaseError)
      })
    }
    console.error('event checkout session error', error)
    await trackInsightEvent('checkout_failed', {
      route: '/events/checkout',
      properties: { reason: 'exception' },
    })
    return NextResponse.json({ error: 'Unable to create checkout session.' }, { status: 500 })
  }
}
