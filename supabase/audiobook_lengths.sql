-- Pagewell: audiobook lengths already looked up, shared by every account so each book is asked for once.
-- Run once in Supabase's SQL Editor. Holds titles and lengths only, nothing about who asked.
create table if not exists public.audiobook_lengths (
  key text primary key,
  minutes integer,                 -- null: looked up, nothing found
  checked_at timestamptz not null default now()
);
-- No policies on purpose: only the audiobook-length function (service role) can read or write it.
alter table public.audiobook_lengths enable row level security;
revoke all on public.audiobook_lengths from anon, authenticated;
grant select, insert, update on public.audiobook_lengths to service_role;
