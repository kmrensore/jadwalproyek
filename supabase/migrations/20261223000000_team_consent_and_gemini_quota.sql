begin;

alter table public.team_connections enable row level security;
alter table public.team_connections add column if not exists accepted_at timestamptz;
alter table public.team_connections alter column status set default 'pending';

-- Koneksi lama dibuat tanpa persetujuan penerima dan harus dikonfirmasi ulang.
update public.team_connections
set status = 'pending'
where status = 'connected' and accepted_at is null;

create or replace function public.is_team_connected(owner_a text, owner_b text)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select owner_a = auth.uid()::text and exists (
    select 1
    from public.team_connections
    where status = 'connected' and accepted_at is not null
      and (
        (owner_id_a = owner_a and owner_id_b = owner_b)
        or
        (owner_id_a = owner_b and owner_id_b = owner_a)
      )
  );
$$;

drop policy if exists "Team connections participant read" on public.team_connections;
create policy "Team connections participant read"
  on public.team_connections for select to authenticated
  using (owner_id_a = auth.uid()::text or owner_id_b = auth.uid()::text);
drop policy if exists "Team connections owner insert" on public.team_connections;
drop policy if exists "Team connections owner update" on public.team_connections;
drop policy if exists "Team connections owner delete" on public.team_connections;
drop policy if exists "Team connections participant delete" on public.team_connections;
revoke insert, update, delete on public.team_connections from public, anon, authenticated;
grant select on public.team_connections to authenticated;

create or replace function public.request_team_connection(p_owner_id text, p_role text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  sender_id text := auth.uid()::text;
  recipient_id text := lower(btrim(p_owner_id));
  connection_id text;
  sender_name text;
  recipient_name text;
begin
  if sender_id is null or recipient_id is null or recipient_id = sender_id then
    raise exception 'Undangan tim tidak valid';
  end if;

  select full_name into sender_name from public.profiles where owner_id = sender_id;
  select full_name into recipient_name from public.profiles where owner_id = recipient_id;
  if sender_name is null or recipient_name is null then
    raise exception 'Akun pengirim atau penerima tidak ditemukan';
  end if;

  select id into connection_id
  from public.team_connections
  where (owner_id_a = sender_id and owner_id_b = recipient_id)
     or (owner_id_a = recipient_id and owner_id_b = sender_id)
  order by accepted_at desc nulls last, created_at
  limit 1;
  if found then return connection_id; end if;

  connection_id := 'team-' || least(sender_id, recipient_id) || '-' || greatest(sender_id, recipient_id);
  insert into public.team_connections (id, owner_id_a, owner_name_a, owner_id_b, owner_name_b, role_b, status)
  values (connection_id, sender_id, sender_name, recipient_id, recipient_name, left(btrim(p_role), 100), 'pending')
  on conflict do nothing;
  return connection_id;
end;
$$;

create or replace function public.accept_team_connection(p_connection_id text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with accepted as (
    update public.team_connections
    set status = 'connected', accepted_at = now(), connected_at = now()
    where id = p_connection_id and owner_id_b = auth.uid()::text
      and owner_id_a <> owner_id_b and status = 'pending' and accepted_at is null
    returning id
  )
  select exists (select 1 from accepted);
$$;

create or replace function public.remove_team_connection(p_connection_id text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with target as (
    select id, owner_id_a, owner_id_b, accepted_at
    from public.team_connections
    where id = p_connection_id
      and auth.uid()::text in (owner_id_a, owner_id_b)
  ), removed as (
    delete from public.team_connections as connection
    using target
    where connection.id = target.id
       or (
         target.accepted_at is not null
         and (
           (connection.owner_id_a = target.owner_id_a and connection.owner_id_b = target.owner_id_b)
           or (connection.owner_id_a = target.owner_id_b and connection.owner_id_b = target.owner_id_a)
         )
       )
    returning connection.id
  )
  select exists (select 1 from removed);
$$;

revoke all on function public.request_team_connection(text, text) from public, anon;
grant execute on function public.request_team_connection(text, text) to authenticated;
revoke all on function public.accept_team_connection(text) from public, anon;
grant execute on function public.accept_team_connection(text) to authenticated;
revoke all on function public.remove_team_connection(text) from public, anon;
grant execute on function public.remove_team_connection(text) to authenticated;

-- Kuota Gemini per akun dan hari UTC. Satu baris per akun.
create table if not exists public.gemini_request_quota (
  user_id uuid primary key references auth.users(id) on delete cascade,
  usage_day date not null,
  request_count integer not null
);

alter table public.gemini_request_quota enable row level security;
revoke all on public.gemini_request_quota from public, anon, authenticated;

create or replace function public.reserve_gemini_request()
returns boolean
language sql
security definer
set search_path = ''
as $$
  with request as (
    insert into public.gemini_request_quota as quota (user_id, usage_day, request_count)
    select auth.uid(), (now() at time zone 'UTC')::date, 1
    where auth.uid() is not null
    on conflict (user_id) do update
    set usage_day = excluded.usage_day,
        request_count = case when quota.usage_day = excluded.usage_day then quota.request_count + 1 else 1 end
    where quota.usage_day < excluded.usage_day
       or (quota.usage_day = excluded.usage_day and quota.request_count < 30)
    returning user_id
  )
  select exists (select 1 from request);
$$;

revoke all on function public.reserve_gemini_request() from public, anon;
grant execute on function public.reserve_gemini_request() to authenticated;

commit;
