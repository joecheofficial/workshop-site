# Joechella named group tickets

Purchasers can buy 1–10 weekend tickets, with a full name required for each ticket. One contact email receives one confirmation listing all names, along with the existing Weekenders and intake links. The selected contribution is per ticket and Stripe charges that amount times the number of names.

Each guest is a separate `event_registrations` row, with the real purchaser email shared across the booking, the same Stripe session ID, and a distinct `ticket_index`. Do not deduplicate these rows by email when preparing the door list. Sum `amount_paid` across rows for revenue; it is apportioned across the booking, not repeated for every guest. Existing registrations retain NULL `ticket_index` and their existing uniqueness rule.

Migration `023_joechella_named_tickets.sql` was applied to project `vthjaejffmicevfrickp` on 8 December 2026 before enabling the new checkout. Schema/index readback verified. No existing guest data was rewritten. Both payment webhook and return-page finalization save the whole booking atomically; session/index uniqueness makes retries safe. Email delivery is keyed by booking so subsequent purchases from the same email receive their own confirmation. Reconciliation routes named bookings through the same fulfillment path.

Validation: full test suite (508 passing); full Next production build with Node 24 and webpack; mobile browser check at 390px for quantity/name changes, three-ticket US$84 total, submitted name array, and no horizontal overflow. Browser payment requests were intercepted locally; no real payment or confirmation email was created. Default Turbopack build encountered an existing Google-font query-loader error; webpack production build passed without source changes to fonts/configuration. GitNexus was unavailable; reviewed source callers and payment/webhook/reconciliation flow directly.

Rollback: revert the application feature if needed; leave the additive database column and uniqueness indexes in place so existing named bookings remain readable and retriable. Do not restore the old email-only index while named bookings share a purchaser email.
