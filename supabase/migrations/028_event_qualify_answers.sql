-- 028_event_qualify_answers.sql
--
-- Answers to the qualifying questions on the paid-ads class sign-up page
-- (Illy 10 Dec 2026, her sales mentor's "add friction" advice). One row per
-- submitted form on that page, including people screened out by a "no" to
-- investing, so we can see how many the questions turn away.
--
-- qualified = true rows also have a normal event_registrations row (same
-- event_slug + attendee_email). Append-only.

create table if not exists public.event_qualify_answers (
  id bigint generated always as identity primary key,
  event_slug text not null,
  attendee_name text,
  attendee_email text not null,
  whatsapp_number text,
  role text not null,
  revenue text not null,
  invest text not null,
  qualified boolean not null,
  acquisition_ref text,
  page_path text,
  created_at timestamptz not null default now()
);

create index if not exists event_qualify_answers_event_idx on public.event_qualify_answers (event_slug, attendee_email);

-- Server only (service role). Nobody reads or writes this from a browser.
alter table public.event_qualify_answers enable row level security;
revoke all on public.event_qualify_answers from anon, authenticated;
