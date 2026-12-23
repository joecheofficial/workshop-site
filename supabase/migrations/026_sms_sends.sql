-- 026_sms_sends.sql
--
-- One row per class text we try to send (Illy 9 Dec 2026: automatic reminder
-- texts for class sign-ups who ticked the text box). The unique key is the
-- guard against double sends: a text is claimed here BEFORE it goes to Twilio,
-- so a second cron run, a retry or an overlap can never send the same text to
-- the same number twice. A failed send stays failed; nothing retries it.

create table if not exists public.sms_sends (
  id bigint generated always as identity primary key,
  event_slug text not null,
  phone text not null,
  kind text not null check (kind in ('confirmation', 'day_before', 't15m', 'started')),
  attendee_email text not null,
  body text not null,
  status text not null default 'sending' check (status in ('sending', 'sent', 'failed')),
  twilio_sid text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_slug, phone, kind)
);

create index if not exists sms_sends_event_idx on public.sms_sends (event_slug, kind);

-- Server only (service role). Nobody reads or writes this from a browser.
alter table public.sms_sends enable row level security;
revoke all on public.sms_sends from anon, authenticated;
