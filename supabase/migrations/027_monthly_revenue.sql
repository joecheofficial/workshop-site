-- Monthly revenue band from the after-sign-up profile step (Illy 10 Dec 2026).
-- Optional answer; values come from MONTHLY_REVENUE_OPTIONS in src/lib/event-intake.ts.
alter table public.event_registrations add column if not exists monthly_revenue text;
alter table public.event_registration_intake add column if not exists monthly_revenue text;
