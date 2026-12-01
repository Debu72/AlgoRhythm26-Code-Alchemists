-- Optional column to persist user's topic interests in Supabase profiles
alter table public.profiles
  add column if not exists interests text[] not null default '{}';
