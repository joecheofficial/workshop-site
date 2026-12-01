-- 022_personal_letters.sql
--
-- Joe's personal after-class letter (Illy 1 Dec 2026: "build it" for the
-- Thu 3 Dec letter). Page: /letter/<code> (src/app/letter/[code]/route.ts).
--
-- personal_letters: one row per person per event. `code` is the random link
-- code (never a name, Illy's links rule). The personal line is drafted per
-- person and only shows on the live page once line_status = 'approved' (Illy
-- checks the sheet first); until then readers see the warm fallback line.
-- wa_target picks the WhatsApp number the letter's button opens.
--
-- personal_letter_events: what each reader did on the page (opened, read to
-- the end, picked an answer, wrote words, tapped WhatsApp or booking). Read by
-- the Lina alert job agents/lina/src/letter-read-alert.js.

create table if not exists public.personal_letters (
  code text primary key,
  event_slug text not null,
  attendee_email text not null,
  line_came text,
  line_missed text,
  line_source text check (line_source in ('words', 'level', 'fallback', 'auto')),
  line_status text not null default 'draft' check (line_status in ('draft', 'approved')),
  wa_target text check (wa_target in ('joe', 'business', 'illy')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_slug, attendee_email)
);

comment on table public.personal_letters is
  'Joe''s personal letter links (workshop-site /letter/<code>). One row per person per event; personal line shows only when line_status = approved.';

create table if not exists public.personal_letter_events (
  id bigint generated always as identity primary key,
  code text not null references public.personal_letters(code) on delete cascade,
  kind text not null check (kind in ('open', 'read_end', 'pick', 'words', 'wa_click', 'book_click')),
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists personal_letter_events_code_kind on public.personal_letter_events (code, kind);
create index if not exists personal_letter_events_created on public.personal_letter_events (created_at);

-- Service key only (the site and the Studio jobs). No public access.
alter table public.personal_letters enable row level security;
alter table public.personal_letter_events enable row level security;

notify pgrst, 'reload schema';

-- UNDO (only if needed):
-- drop table if exists public.personal_letter_events;
-- drop table if exists public.personal_letters;
