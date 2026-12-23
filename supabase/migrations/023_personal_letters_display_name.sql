-- 023_personal_letters_display_name.sql
-- The name Joe's letter uses for this reader when the sign-up name won't read
-- well (an email address typed as a name, a nickname they prefer). Set from
-- Illy's check sheet. Empty = first name from the sign-up.
alter table public.personal_letters add column if not exists display_name text;
notify pgrst, 'reload schema';
-- UNDO: alter table public.personal_letters drop column if exists display_name;
