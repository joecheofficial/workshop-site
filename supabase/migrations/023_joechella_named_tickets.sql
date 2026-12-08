BEGIN;
ALTER TABLE public.event_registrations ADD COLUMN IF NOT EXISTS ticket_index integer;
ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_named_ticket_scope
  CHECK (ticket_index IS NULL OR (event_slug = 'joechella-big-one-december-11-2026' AND ticket_index BETWEEN 1 AND 10 AND stripe_session_id IS NOT NULL));
DROP INDEX IF EXISTS public.event_registrations_unique_confirmed_email;
CREATE UNIQUE INDEX event_registrations_unique_confirmed_email
  ON public.event_registrations (event_slug, lower(attendee_email))
  WHERE status = 'confirmed' AND ticket_index IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS event_registrations_session_ticket
  ON public.event_registrations (stripe_session_id, ticket_index);
COMMENT ON COLUMN public.event_registrations.ticket_index IS 'Named Joechella ticket position within a paid Stripe booking; attendee_email is the purchaser contact shared by the booking. NULL preserves legacy registrations.';
COMMIT;
