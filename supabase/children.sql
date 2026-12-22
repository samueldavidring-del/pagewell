-- Pagewell 1.3: children's reading logs, shared by up to two parents.
-- Run once in Supabase's SQL Editor. Safe to run again.
--
-- Kept apart from public.docs on purpose: the app loads every docs row a person is allowed to see, so
-- a child's rows there would show up in the parent's own log on older versions.
-- These tables are NOT in supabase_realtime on purpose: delete notices skip row-level security.

create table if not exists public.children (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30),
  color text not null default 'green' check (color in ('green','blue','orange','pink','purple','red')),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.child_parents (
  child_id uuid not null references public.children(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (child_id, user_id)
);
create index if not exists child_parents_user on public.child_parents(user_id);

create table if not exists public.child_docs (
  child_id uuid not null references public.children(id) on delete cascade,
  id text not null check (char_length(id) between 1 and 200),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (child_id, id)
);

-- Only a hash of the link's code is stored, so the table alone can't be used to join.
create table if not exists public.child_invites (
  token_hash text primary key,
  child_ids uuid[] not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days'
);

alter table public.children enable row level security;
alter table public.child_parents enable row level security;
alter table public.child_docs enable row level security;
alter table public.child_invites enable row level security;

-- No policies on these three: they are only reached through the functions below.
revoke all on public.children, public.child_parents, public.child_invites from anon, authenticated;
revoke all on public.child_docs from anon, authenticated;
grant select, insert, update, delete on public.child_docs to authenticated;

create or replace function public.is_child_parent(child uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.child_parents p join public.children c on c.id = p.child_id
    where p.child_id = child and p.user_id = auth.uid() and c.deleted_at is null);
$$;

drop policy if exists "parents read" on public.child_docs;
drop policy if exists "parents add" on public.child_docs;
drop policy if exists "parents change" on public.child_docs;
drop policy if exists "parents remove" on public.child_docs;
create policy "parents read"   on public.child_docs for select to authenticated using (public.is_child_parent(child_id));
create policy "parents add"    on public.child_docs for insert to authenticated with check (public.is_child_parent(child_id));
create policy "parents change" on public.child_docs for update to authenticated using (public.is_child_parent(child_id)) with check (public.is_child_parent(child_id));
create policy "parents remove" on public.child_docs for delete to authenticated using (public.is_child_parent(child_id));

-- When the last parent goes (including by deleting their account), the child's log goes too.
create or replace function public.drop_child_without_parents() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.children where id = old.child_id for update;
  if not exists (select 1 from public.child_parents where child_id = old.child_id) then
    delete from public.children where id = old.child_id;
  end if;
  return null;
end; $$;
drop trigger if exists drop_child_without_parents on public.child_parents;
create trigger drop_child_without_parents after delete on public.child_parents
  for each row execute function public.drop_child_without_parents();

-- Everything the app needs to list a parent's children. Also clears what has expired.
create or replace function public.my_children() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  delete from public.children where deleted_at < now() - interval '30 days';
  delete from public.child_invites where expires_at < now();
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'color', c.color, 'deleted_at', c.deleted_at,
      'other', (select u.email from public.child_parents o join auth.users u on u.id = o.user_id
                where o.child_id = c.id and o.user_id <> me limit 1)) order by c.created_at, c.id)
    from public.children c join public.child_parents p on p.child_id = c.id where p.user_id = me), '[]'::jsonb);
end; $$;

create or replace function public.add_child(child_name text, child_color text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); new_id uuid;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if (select count(*) from public.child_parents where user_id = me) >= 12 then raise exception 'You can have up to 12 children''s profiles.'; end if;
  insert into public.children (name, color) values (btrim(child_name), child_color) returning id into new_id;
  insert into public.child_parents (child_id, user_id) values (new_id, me);
  return new_id;
end; $$;

create or replace function public.edit_child(child uuid, child_name text, child_color text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_child_parent(child) then raise exception 'That profile isn''t available.'; end if;
  update public.children set name = btrim(child_name), color = child_color where id = child;
end; $$;

create or replace function public.delete_child(child uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_child_parent(child) then raise exception 'That profile isn''t available.'; end if;
  update public.children set deleted_at = now() where id = child;
end; $$;

create or replace function public.restore_child(child uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.child_parents where child_id = child and user_id = auth.uid()) then raise exception 'That profile isn''t available.'; end if;
  update public.children set deleted_at = null where id = child;
end; $$;

create or replace function public.leave_child(child uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  perform 1 from public.children where id = child for update;
  if not exists (select 1 from public.child_parents where child_id = child and user_id = me) then raise exception 'That profile isn''t available.'; end if;
  if not exists (select 1 from public.child_parents where child_id = child and user_id <> me) then raise exception 'You''re the only parent on this profile. Delete it instead.'; end if;
  delete from public.child_parents where child_id = child and user_id = me;
end; $$;

-- Returns the code for a one-time link. Making a new link cancels this person's earlier ones.
create or replace function public.invite_parent(child_list uuid[]) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); code text; c uuid;
begin
  if me is null then raise exception 'Not signed in'; end if;
  if coalesce(cardinality(child_list), 0) not between 1 and 12 then raise exception 'Choose at least one child.'; end if;
  foreach c in array child_list loop
    if c is null or not public.is_child_parent(c) then raise exception 'That profile isn''t available.'; end if;
    if (select count(*) from public.child_parents where child_id = c) >= 2 then raise exception 'That profile already has two parents.'; end if;
  end loop;
  delete from public.child_invites where created_by = me;
  code := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.child_invites (token_hash, child_ids, created_by)
    values (encode(sha256(convert_to(code, 'UTF8')), 'hex'), child_list, me);
  return code;
end; $$;

-- What a link is for, shown before joining. Null if it's used, expired or was cancelled.
create or replace function public.read_invite(code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Not signed in'; end if;
  return (select jsonb_build_object('from', u.email, 'mine', i.created_by = me,
      'names', (select jsonb_agg(c.name order by c.created_at, c.id) from public.children c
                join public.child_parents p on p.child_id = c.id and p.user_id = i.created_by
                where c.id = any(i.child_ids) and c.deleted_at is null))
    from public.child_invites i join auth.users u on u.id = i.created_by
    where i.token_hash = encode(sha256(convert_to(code, 'UTF8')), 'hex') and i.expires_at > now());
end; $$;

create or replace function public.accept_invite(code text) returns integer
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); inv public.child_invites; c uuid; n integer := 0;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select * into inv from public.child_invites
    where token_hash = encode(sha256(convert_to(code, 'UTF8')), 'hex') and expires_at > now() for update;
  if not found then raise exception 'That link has expired or was already used. Ask for a new one.'; end if;
  if inv.created_by = me then raise exception 'This is your own link. Send it to the other parent.'; end if;
  for c in select x from unnest(inv.child_ids) x order by x loop
    perform 1 from public.children where id = c and deleted_at is null for update;
    if found and exists (select 1 from public.child_parents where child_id = c and user_id = inv.created_by)
       and not exists (select 1 from public.child_parents where child_id = c and user_id = me)
       and (select count(*) from public.child_parents where child_id = c) < 2 then
      insert into public.child_parents (child_id, user_id) values (c, me);
      n := n + 1;
    end if;
  end loop;
  if n = 0 then raise exception 'There''s nothing to join with that link. Ask for a new one.'; end if;
  delete from public.child_invites where token_hash = inv.token_hash;
  return n;
end; $$;

do $$ declare f text; begin
  foreach f in array array['is_child_parent(uuid)','my_children()','add_child(text,text)','edit_child(uuid,text,text)','delete_child(uuid)',
    'restore_child(uuid)','leave_child(uuid)','invite_parent(uuid[])','read_invite(text)','accept_invite(text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  execute 'revoke all on function public.drop_child_without_parents() from public, anon, authenticated';
end $$;
