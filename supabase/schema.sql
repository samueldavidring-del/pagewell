-- Bookfellow: one table holds books, daily entries and Hundred Shelf progress.
-- Each row belongs to one signed-in user, and row-level security keeps it private to them.
create table if not exists public.docs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.docs enable row level security;

drop policy if exists "read own" on public.docs;
drop policy if exists "insert own" on public.docs;
drop policy if exists "update own" on public.docs;
drop policy if exists "delete own" on public.docs;
create policy "read own"   on public.docs for select using (auth.uid() = user_id);
create policy "insert own" on public.docs for insert with check (auth.uid() = user_id);
create policy "update own" on public.docs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own" on public.docs for delete using (auth.uid() = user_id);

grant select, insert, update, delete on public.docs to authenticated;

-- live updates between devices
alter publication supabase_realtime add table public.docs;
