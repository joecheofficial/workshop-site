-- 025_sms_consents.sql
--
-- Proof that a person chose to get text messages (Joe 7 Dec 2026, US texting on
-- +1 646-906-9332). One row per tick of the optional box on a class sign-up:
-- who, which number, when, on which page, and the exact words they agreed to.
--
-- Append-only. No row means no permission to text. A later STOP is held by
-- Twilio for the sender; withdrawn_at is for requests that reach us another way.

create table if not exists public.sms_consents (
  id bigint generated always as identity primary key,
  event_slug text not null,
  attendee_email text not null,
  phone text not null,
  sender text not null,
  purpose text not null,
  method text not null,
  page_path text,
  consent_text text not null,
  consent_version text not null,
  consented_at timestamptz not null default now(),
  withdrawn_at timestamptz
);

create index if not exists sms_consents_phone_idx on public.sms_consents (phone);
create index if not exists sms_consents_event_idx on public.sms_consents (event_slug, attendee_email);

-- Server only (service role). Nobody reads or writes this from a browser.
alter table public.sms_consents enable row level security;
revoke all on public.sms_consents from anon, authenticated;
