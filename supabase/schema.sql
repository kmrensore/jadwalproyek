-- ============================================================================
-- SKEMA & MIGRASI LENGKAP SUPABASE SQL: JADWALPRO TERBARU (FIXED FOR PROFILES)
-- Jalankan di: Supabase Dashboard -> SQL Editor -> Klik "Run" (Tombol Hijau)
-- Script ini bersifat aman (IDEMPOTENT / IF NOT EXISTS) sehingga tidak akan menghapus data lama.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABEL PROFILES (Biodata Pengguna, Kontak & Foto Profil)
-- Menggunakan owner_id (ID Auth User) sebagai primary key
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  owner_id text primary key,
  full_name text not null default 'User',
  phone text not null default '-',
  email text not null default '',
  avatar_url text default '',
  created_at timestamptz not null default now()
);

-- Kolom tambahan jika tabel profiles sudah ada sebelumnya
alter table public.profiles add column if not exists avatar_url text default '';
alter table public.profiles add column if not exists full_name text not null default 'User';
alter table public.profiles add column if not exists phone text not null default '-';
alter table public.profiles add column if not exists email text not null default '';

-- Trigger otomatis membuat profil saat Sign Up di Supabase Auth
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (owner_id, full_name, phone, email, avatar_url)
  values (
    new.id::text,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.raw_user_meta_data->>'phone', '-'),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'avatar_url', '')
  )
  on conflict (owner_id) do update set
    full_name = excluded.full_name,
    phone = excluded.phone,
    email = excluded.email,
    avatar_url = excluded.avatar_url;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

drop trigger if exists on_auth_user_profile_updated on auth.users;
create trigger on_auth_user_profile_updated
after update of raw_user_meta_data, email on auth.users
for each row
when (old.raw_user_meta_data is distinct from new.raw_user_meta_data or old.email is distinct from new.email)
execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. TABEL PROYEK (projects) + Cabang Program JSONB
-- ----------------------------------------------------------------------------
create table if not exists public.projects (
  id text primary key default ('proj-' || substr(gen_random_uuid()::text, 1, 8)),
  owner_id text not null default 'owner-default',
  owner_name text not null default 'User',
  name text not null,
  color text not null default '#6366f1',
  programs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.projects add column if not exists owner_id text not null default 'owner-default';
alter table public.projects add column if not exists owner_name text not null default 'User';
alter table public.projects add column if not exists programs jsonb not null default '[]'::jsonb;

-- ----------------------------------------------------------------------------
-- 3. TABEL TUGAS JADWAL (schedule_entries) + Proyek Menyambung & Durasi
-- ----------------------------------------------------------------------------
create table if not exists public.schedule_entries (
  id text primary key default ('ent-' || substr(gen_random_uuid()::text, 1, 8)),
  owner_id text not null default 'owner-default',
  owner_name text not null default 'User',
  owner_phone text not null default '',
  owner_email text not null default '',
  project_id text references public.projects(id) on delete set null,
  program_id text,
  entry_date date not null,
  completed_date date,
  duration_days integer default 1,
  title text not null,
  status text not null check (status in ('belum_mulai', 'berjalan', 'selesai')) default 'belum_mulai',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.schedule_entries add column if not exists owner_id text not null default 'owner-default';
alter table public.schedule_entries add column if not exists owner_name text not null default 'User';
alter table public.schedule_entries add column if not exists owner_phone text not null default '';
alter table public.schedule_entries add column if not exists owner_email text not null default '';
alter table public.schedule_entries add column if not exists program_id text;
alter table public.schedule_entries add column if not exists completed_date date;
alter table public.schedule_entries add column if not exists duration_days integer default 1;

-- ----------------------------------------------------------------------------
-- 4. TABEL ABSENSI (attendance) + Foto Watermark, Lokasi GPS & Lembur
-- ----------------------------------------------------------------------------
create table if not exists public.attendance (
  id text primary key default ('att-' || substr(gen_random_uuid()::text, 1, 8)),
  owner_id text not null default 'owner-default',
  owner_name text not null default 'User',
  entry_date date not null,
  type text not null check (type in ('hadir', 'izin', 'cuti', 'sakit')) default 'hadir',
  check_in_time text,
  check_out_time text,
  work_duration_hours numeric default 0,
  regular_work_hours numeric default 0,
  overtime_hours numeric default 0,
  shift_category text default 'normal',
  shift_notes text default '',
  check_in_photo text,
  check_in_location text,
  check_out_photo text,
  check_out_location text,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_attendance_owner_date unique (owner_id, entry_date)
);

alter table public.attendance add column if not exists regular_work_hours numeric default 0;
alter table public.attendance add column if not exists overtime_hours numeric default 0;
alter table public.attendance add column if not exists shift_category text default 'normal';
alter table public.attendance add column if not exists shift_notes text default '';
alter table public.attendance add column if not exists check_in_photo text;
alter table public.attendance add column if not exists check_in_location text;
alter table public.attendance add column if not exists check_out_photo text;
alter table public.attendance add column if not exists check_out_location text;

-- ----------------------------------------------------------------------------
-- 5. TABEL PENGINGAT & ALARM ACARA (reminders)
-- ----------------------------------------------------------------------------
create table if not exists public.reminders (
  id text primary key default ('rem-' || substr(gen_random_uuid()::text, 1, 8)),
  owner_id text not null default 'owner-default',
  owner_name text not null default 'User',
  title text not null,
  reminder_date date not null,
  start_time text not null,
  end_time text not null,
  notify_before_minutes integer default 15,
  notes text not null default '',
  is_active boolean not null default true,
  is_triggered boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. TABEL EVALUASI PERFORMA AI (ai_performance)
-- ----------------------------------------------------------------------------
create table if not exists public.ai_performance (
  id text primary key default ('ai-' || substr(gen_random_uuid()::text, 1, 8)),
  owner_id text not null default 'owner-default',
  owner_name text not null default 'User',
  image_url text,
  image_name text,
  score integer default 0,
  summary text not null default '',
  strengths jsonb not null default '[]'::jsonb,
  improvements jsonb not null default '[]'::jsonb,
  recommendations jsonb not null default '[]'::jsonb,
  analyzed_date_range text default '',
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 7. INDEX UNTUK PERFORMA QUERY
-- ----------------------------------------------------------------------------
create index if not exists idx_entries_date on public.schedule_entries (entry_date);
create index if not exists idx_entries_owner on public.schedule_entries (owner_id);
create index if not exists idx_attendance_date on public.attendance (entry_date);
create index if not exists idx_attendance_owner on public.attendance (owner_id);
create index if not exists idx_reminders_date on public.reminders (reminder_date);
create index if not exists idx_reminders_owner on public.reminders (owner_id);

-- ----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS) - Izinkan Akses Data
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.schedule_entries enable row level security;
alter table public.attendance enable row level security;
alter table public.reminders enable row level security;
alter table public.ai_performance enable row level security;

create table if not exists public.team_connections (
  id text primary key,
  owner_id_a text not null,
  owner_name_a text not null default 'Akun A',
  owner_email_a text not null default '',
  owner_id_b text not null,
  owner_name_b text not null default 'Akun B',
  owner_email_b text not null default '',
  role_b text,
  status text not null default 'pending',
  auto_sync boolean not null default true,
  connected_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint uq_team_connection_pair unique (owner_id_a, owner_id_b)
);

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

drop policy if exists "Allow all profiles access" on public.profiles;
drop policy if exists "Profiles own or connected read" on public.profiles;
create policy "Profiles own or connected read"
  on public.profiles for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));

drop policy if exists "Allow access to projects" on public.projects;
drop policy if exists "Projects own or connected read" on public.projects;
create policy "Projects own or connected read" on public.projects for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "Projects owner write" on public.projects;
create policy "Projects owner write" on public.projects for all
  using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);

drop policy if exists "Allow access to schedule_entries" on public.schedule_entries;
drop policy if exists "Entries own or connected read" on public.schedule_entries;
create policy "Entries own or connected read" on public.schedule_entries for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "Entries owner write" on public.schedule_entries;
create policy "Entries owner write" on public.schedule_entries for all
  using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);

drop policy if exists "Allow access to attendance" on public.attendance;
drop policy if exists "Attendance own or connected read" on public.attendance;
create policy "Attendance own or connected read" on public.attendance for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "Attendance owner write" on public.attendance;
create policy "Attendance owner write" on public.attendance for all
  using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);

drop policy if exists "Allow access to reminders" on public.reminders;
drop policy if exists "Reminders own or connected read" on public.reminders;
create policy "Reminders own or connected read" on public.reminders for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "Reminders owner write" on public.reminders;
create policy "Reminders owner write" on public.reminders for all
  using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);

drop policy if exists "Allow access to ai_performance" on public.ai_performance;
drop policy if exists "AI own or connected read" on public.ai_performance;
create policy "AI own or connected read" on public.ai_performance for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "AI owner write" on public.ai_performance;
create policy "AI owner write" on public.ai_performance for all
  using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);
