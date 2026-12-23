-- 024_personal_letter_events_apply.sql
-- Joe's letter: the backup link is now "Apply for early access" (Illy's one-door
-- rule, 1 Dec 2026), tracked as apply_click. book_click stays valid for history.
alter table public.personal_letter_events drop constraint if exists personal_letter_events_kind_check;
alter table public.personal_letter_events add constraint personal_letter_events_kind_check
  check (kind in ('open', 'read_end', 'pick', 'words', 'wa_click', 'book_click', 'apply_click'));
notify pgrst, 'reload schema';
-- UNDO: same two statements with the old list ('open','read_end','pick','words','wa_click','book_click').
