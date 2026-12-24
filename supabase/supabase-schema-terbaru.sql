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
  status text not null check (status in ('belum_mulai', 'berjalan', 'tertunda', 'selesai')) default 'belum_mulai',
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
alter table public.schedule_entries add column if not exists suspended_date date;
alter table public.schedule_entries add column if not exists additional_tasks jsonb not null default '[]'::jsonb;
alter table public.schedule_entries drop constraint if exists schedule_entries_status_check;
alter table public.schedule_entries add constraint schedule_entries_status_check check (status in ('belum_mulai', 'berjalan', 'tertunda', 'selesai'));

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
alter table public.attendance add column if not exists is_late boolean default false;
alter table public.attendance add column if not exists late_reason text default '';
alter table public.attendance add column if not exists is_overtime_confirmed boolean default false;
alter table public.attendance add column if not exists overtime_reason text default '';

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
-- 7. TABEL REKAM SUARA & TRANSKRIPSI AI (voice_memos)
-- ----------------------------------------------------------------------------
create table if not exists public.voice_memos (
  id text primary key default ('memo-' || substr(gen_random_uuid()::text, 1, 8)),
  owner_id text not null default 'owner-default',
  owner_name text not null default 'User',
  title text not null,
  transcript text not null,
  summary text not null default '',
  category text default 'Umum',
  key_points jsonb not null default '[]'::jsonb,
  action_items jsonb not null default '[]'::jsonb,
  risk_mitigation jsonb not null default '[]'::jsonb,
  duration_seconds integer default 0,
  audio_url text,
  created_at timestamptz not null default now()
);

alter table public.voice_memos add column if not exists category text default 'Umum';
alter table public.voice_memos add column if not exists risk_mitigation jsonb not null default '[]'::jsonb;
alter table public.voice_memos add column if not exists audio_url text;

-- ----------------------------------------------------------------------------
-- 8. TABEL REPORT HASIL PEKERJAAN & PENILAIAN KINERJA AI PRO (work_appraisals)
-- Adaptif untuk berbagai profesi (Editor Video, Sales, Lapangan, IT, dll)
-- ----------------------------------------------------------------------------
create table if not exists public.work_appraisals (
  id text primary key default ('appr-' || substr(gen_random_uuid()::text, 1, 8)),
  owner_id text not null default 'owner-default',
  owner_name text not null default 'User',
  job_role text not null default 'custom',
  job_role_label text not null default 'Spesialis',
  division text not null default 'Umum',
  report_title text not null,
  period_date date not null default current_date,
  metrics jsonb not null default '{}'::jsonb,
  link_url text,
  screenshot_url text,
  screenshot_name text,
  notes text default '',
  score integer not null default 85,
  grade text not null default 'A',
  executive_summary text not null default '',
  industry_benchmark_review text not null default '',
  strengths jsonb not null default '[]'::jsonb,
  improvements jsonb not null default '[]'::jsonb,
  tactical_recommendations jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Kolom sinkronisasi Bukti Kerja & hubungan ke proyek
alter table public.work_appraisals add column if not exists project_id text;
alter table public.work_appraisals add column if not exists evidence_file_url text;
alter table public.work_appraisals add column if not exists evidence_file_name text;
create index if not exists idx_work_appraisals_project on public.work_appraisals (project_id);

-- Konfigurasi sekali saja untuk dashboard Bukti Kerja adaptif per divisi
create table if not exists public.work_evidence_profiles (
  id text primary key,
  owner_id text not null unique,
  owner_name text not null default 'User',
  division text not null,
  role_description text not null,
  output_description text not null,
  dashboard_title text not null,
  dashboard_subtitle text not null default '',
  analysis_prompt text not null default '',
  accent_color text not null default 'violet',
  fields jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_work_evidence_profiles_owner
  on public.work_evidence_profiles (owner_id);

alter table public.work_evidence_profiles enable row level security;

drop policy if exists "Allow access to work evidence profiles" on public.work_evidence_profiles;
drop policy if exists "Evidence profiles own or connected read" on public.work_evidence_profiles;
create policy "Evidence profiles own or connected read"
  on public.work_evidence_profiles for select
  using (owner_id = auth.uid()::text);
drop policy if exists "Evidence profiles owner write" on public.work_evidence_profiles;
create policy "Evidence profiles owner write"
  on public.work_evidence_profiles for all
  using (owner_id = auth.uid()::text)
  with check (owner_id = auth.uid()::text);

-- Bucket penyimpanan foto/screenshot Bukti Kerja
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'work-evidence',
  'work-evidence',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Allow public read work evidence" on storage.objects;
drop policy if exists "Work evidence own or connected read" on storage.objects;
create policy "Work evidence own or connected read"
  on storage.objects for select
  using (
    bucket_id = 'work-evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Allow public upload work evidence" on storage.objects;
drop policy if exists "Work evidence owner upload" on storage.objects;
create policy "Work evidence owner upload"
  on storage.objects for insert
  with check (
    bucket_id = 'work-evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Allow public update work evidence" on storage.objects;
drop policy if exists "Work evidence owner update" on storage.objects;
create policy "Work evidence owner update"
  on storage.objects for update
  using (
    bucket_id = 'work-evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'work-evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Allow public delete work evidence" on storage.objects;
drop policy if exists "Work evidence owner delete" on storage.objects;
create policy "Work evidence owner delete"
  on storage.objects for delete
  using (
    bucket_id = 'work-evidence'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- SISTEM LANGGANAN 7 HARI / INVITE CODE 28 HARI / PROFESIONAL QRIS 30 HARI
-- ============================================================================

create table if not exists public.subscriptions (
  user_id text primary key,
  user_email text not null default '',
  user_name text not null default 'User',
  plan text not null default 'trial_14d',
  status text not null default 'trial_active',
  trial_used boolean not null default false,
  invite_code_used boolean not null default false,
  price_per_month integer not null default 32000,
  started_at timestamptz,
  expires_at timestamptz,
  current_period_end timestamptz,
  last_payment_date timestamptz,
  payment_method text,
  payment_gateway_id text,
  invoice_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint subscriptions_plan_check
    check (plan in ('trial_14d', 'invite_code', 'pro_monthly')),
  constraint subscriptions_status_check
    check (status in ('trial_active', 'invite_active', 'active', 'pending', 'expired'))
);

-- Normalisasi tipe kolom lama agar tidak terjadi uuid = text.
do $$
declare
  fk_name text;
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'subscriptions'
      and column_name = 'user_id'
      and data_type <> 'text'
  ) then
    for fk_name in
      select tc.constraint_name
      from information_schema.table_constraints tc
      join information_schema.key_column_usage kcu
        on tc.constraint_name = kcu.constraint_name
       and tc.table_schema = kcu.table_schema
      where tc.table_schema = 'public'
        and tc.table_name = 'subscriptions'
        and tc.constraint_type = 'FOREIGN KEY'
        and kcu.column_name = 'user_id'
    loop
      execute format('alter table public.subscriptions drop constraint %I', fk_name);
    end loop;
    alter table public.subscriptions
      alter column user_id type text using user_id::text;
  end if;
end;
$$;

alter table public.subscriptions add column if not exists user_email text not null default '';
alter table public.subscriptions add column if not exists user_name text not null default 'User';
alter table public.subscriptions add column if not exists plan text not null default 'trial_14d';
alter table public.subscriptions add column if not exists status text not null default 'trial_active';
alter table public.subscriptions add column if not exists trial_used boolean not null default false;
alter table public.subscriptions add column if not exists invite_code_used boolean not null default false;
alter table public.subscriptions add column if not exists price_per_month integer not null default 32000;
alter table public.subscriptions add column if not exists started_at timestamptz;
alter table public.subscriptions add column if not exists expires_at timestamptz;
alter table public.subscriptions add column if not exists current_period_end timestamptz;
alter table public.subscriptions add column if not exists last_payment_date timestamptz;
alter table public.subscriptions add column if not exists payment_method text;
alter table public.subscriptions add column if not exists payment_gateway_id text;
alter table public.subscriptions add column if not exists invoice_history jsonb not null default '[]'::jsonb;
alter table public.subscriptions add column if not exists created_at timestamptz not null default now();
alter table public.subscriptions add column if not exists updated_at timestamptz not null default now();

-- Lepaskan constraint lama terlebih dahulu agar nilai lama dapat dimigrasikan.
alter table public.subscriptions drop constraint if exists subscriptions_plan_check;
alter table public.subscriptions drop constraint if exists subscriptions_status_check;

-- Migrasi nilai lama sebelum constraints baru diterapkan.
update public.subscriptions
set plan = case
  when lower(coalesce(trim(plan), '')) in ('trial_14d', 'free_trial_14d') then 'trial_14d'
  when lower(coalesce(trim(plan), '')) in ('invite_code', 'invitation', 'invite') then 'invite_code'
  when lower(coalesce(trim(plan), '')) in (
    'pro_monthly',
    'pro',
    'professional',
    'monthly',
    'paid',
    'free_trial_7d',
    'trial_7d',
    'trial'
  ) then case
    when lower(coalesce(trim(plan), '')) in ('free_trial_7d', 'trial_7d', 'trial') then 'trial_14d'
    else 'pro_monthly'
  end
  else 'trial_14d'
end
where plan is null
   or btrim(plan) = ''
   or lower(trim(plan)) not in (
     'trial_14d',
     'invite_code',
     'pro_monthly'
   );

update public.subscriptions
set plan = 'trial_14d'
where plan is null;

update public.subscriptions
set status = case
  when lower(coalesce(trim(status), '')) in ('trial_active', 'trial', 'free_trial') then 'trial_active'
  when lower(coalesce(trim(status), '')) in ('invite_active', 'invitation_active') then 'invite_active'
  when lower(coalesce(trim(status), '')) in ('active', 'paid', 'subscription_active') then 'active'
  when lower(coalesce(trim(status), '')) in ('pending', 'waiting', 'payment_pending') then 'pending'
  else 'expired'
end
where status is null
   or btrim(status) = ''
   or lower(trim(status)) not in (
     'trial_active',
     'invite_active',
     'active',
     'pending',
     'expired'
   );

update public.subscriptions
set status = 'expired'
where status is null;

update public.subscriptions
set trial_used = coalesce(trial_used, plan = 'trial_14d')
where trial_used is null;

update public.subscriptions
set invite_code_used = coalesce(invite_code_used, plan = 'invite_code')
where invite_code_used is null;

update public.subscriptions
set current_period_end = coalesce(current_period_end, expires_at)
where current_period_end is null;

alter table public.subscriptions drop constraint if exists subscriptions_plan_check;
alter table public.subscriptions add constraint subscriptions_plan_check
  check (plan in ('trial_14d', 'invite_code', 'pro_monthly'));
alter table public.subscriptions drop constraint if exists subscriptions_status_check;
alter table public.subscriptions add constraint subscriptions_status_check
  check (status in ('trial_active', 'invite_active', 'active', 'pending', 'expired'));

alter table public.subscriptions add column if not exists trial_used boolean not null default false;
alter table public.subscriptions add column if not exists invite_code_used boolean not null default false;
alter table public.subscriptions add column if not exists current_period_end timestamptz;
alter table public.subscriptions add column if not exists payment_gateway_id text;
alter table public.subscriptions add column if not exists updated_at timestamptz not null default now();

create table if not exists public.invite_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  is_used boolean not null default false,
  used_by text,
  used_at timestamptz,
  duration_days integer not null default 28,
  created_at timestamptz not null default now()
);

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'invite_codes'
      and column_name = 'used_by'
      and data_type <> 'text'
  ) then
    alter table public.invite_codes
      alter column used_by type text using used_by::text;
  end if;
end;
$$;

alter table public.invite_codes add column if not exists is_used boolean not null default false;
alter table public.invite_codes add column if not exists used_by text;
alter table public.invite_codes add column if not exists used_at timestamptz;
alter table public.invite_codes add column if not exists duration_days integer not null default 28;

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id text unique not null,
  user_id text not null,
  gateway text not null default 'midtrans',
  payment_method text not null default 'qris',
  gross_amount integer not null,
  transaction_status text not null default 'pending',
  fraud_status text,
  payment_gateway_id text,
  qr_string text,
  qr_url text,
  raw_notification jsonb,
  paid_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
declare
  fk_name text;
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'payment_transactions'
      and column_name = 'user_id'
      and data_type <> 'text'
  ) then
    for fk_name in
      select tc.constraint_name
      from information_schema.table_constraints tc
      join information_schema.key_column_usage kcu
        on tc.constraint_name = kcu.constraint_name
       and tc.table_schema = kcu.table_schema
      where tc.table_schema = 'public'
        and tc.table_name = 'payment_transactions'
        and tc.constraint_type = 'FOREIGN KEY'
        and kcu.column_name = 'user_id'
    loop
      execute format('alter table public.payment_transactions drop constraint %I', fk_name);
    end loop;
    alter table public.payment_transactions
      alter column user_id type text using user_id::text;
  end if;
end;
$$;

alter table public.payment_transactions add column if not exists payment_gateway_id text;
alter table public.payment_transactions add column if not exists qr_string text;
alter table public.payment_transactions add column if not exists qr_url text;
alter table public.payment_transactions add column if not exists raw_notification jsonb;

create index if not exists idx_subscriptions_expires_at
  on public.subscriptions (expires_at);
create index if not exists idx_payment_transactions_user
  on public.payment_transactions (user_id);
create index if not exists idx_payment_transactions_order
  on public.payment_transactions (order_id);
create index if not exists idx_invite_codes_code
  on public.invite_codes (code);

alter table public.subscriptions enable row level security;
alter table public.invite_codes enable row level security;
alter table public.payment_transactions enable row level security;

drop policy if exists "Users read own subscription" on public.subscriptions;
create policy "Users read own subscription"
  on public.subscriptions for select
  using (auth.uid()::text = user_id);

drop policy if exists "Users read own payment transactions" on public.payment_transactions;
create policy "Users read own payment transactions"
  on public.payment_transactions for select
  using (auth.uid()::text = user_id);

-- Developer/dashboard mengelola kode undangan; RLS terbuka read tidak diberikan.
drop policy if exists "Users cannot read invite codes" on public.invite_codes;
create policy "Users cannot read invite codes"
  on public.invite_codes for select
  using (false);

create or replace function public.initialize_subscription_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  start_time timestamptz := now();
  end_time timestamptz := now() + interval '7 days';
  invite_code_value text := upper(btrim(coalesce(new.raw_user_meta_data->>'invite_code', '')));
  is_pro_plan boolean := coalesce(new.raw_user_meta_data->>'subscription_plan' = 'pro_monthly', false);
  v_invite_code public.invite_codes%rowtype;
begin
  if invite_code_value <> '' then
    select * into v_invite_code
    from public.invite_codes
    where upper(code) = invite_code_value
    for update;

    if not found then
      raise exception 'Kode undangan tidak ditemukan';
    end if;
    if v_invite_code.is_used then
      raise exception 'Kode undangan sudah pernah digunakan';
    end if;

    end_time := start_time + interval '28 days';
    update public.invite_codes
    set is_used = true,
        used_by = new.id::text,
        used_at = start_time
    where id = v_invite_code.id;

    insert into public.subscriptions (
      user_id,
      user_email,
      user_name,
      plan,
      status,
      trial_used,
      invite_code_used,
      price_per_month,
      started_at,
      expires_at,
      current_period_end,
      payment_method,
      invoice_history
    )
    values (
      new.id::text,
      coalesce(new.email, ''),
      coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1)),
      'invite_code',
      'invite_active',
      false,
      true,
      32000,
      start_time,
      end_time,
      end_time,
      'Invite Code',
      '[]'::jsonb
    )
    on conflict (user_id) do nothing;
    return new;
  end if;

  insert into public.subscriptions (
    user_id,
    user_email,
    user_name,
    plan,
    status,
    trial_used,
    invite_code_used,
    price_per_month,
    started_at,
    expires_at,
    current_period_end,
    invoice_history
  )
  values (
    new.id::text,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    case when is_pro_plan then 'pro_monthly' else 'trial_14d' end,
    case when is_pro_plan then 'pending' else 'trial_active' end,
    not is_pro_plan,
    false,
    32000,
    start_time,
    case when not is_pro_plan then end_time end,
    case when not is_pro_plan then end_time end,
    '[]'::jsonb
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_subscription_created on auth.users;
create trigger on_auth_user_subscription_created
after insert on auth.users
for each row execute function public.initialize_subscription_on_signup();

create or replace function public.sync_subscription_expiry()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.expires_at is not null and new.expires_at <= now() then
    new.status := 'expired';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists subscription_expiry_before_write on public.subscriptions;
create trigger subscription_expiry_before_write
before insert or update on public.subscriptions
for each row execute function public.sync_subscription_expiry();

create or replace function public.get_my_subscription()
returns table (
  user_id text,
  plan text,
  status text,
  trial_used boolean,
  invite_code_used boolean,
  started_at timestamptz,
  expires_at timestamptz,
  current_period_end timestamptz,
  last_payment_date timestamptz,
  payment_gateway_id text,
  invoice_history jsonb
)
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.subscriptions s
  set status = 'expired', updated_at = now()
  where s.user_id = auth.uid()::text
    and s.expires_at is not null
    and s.expires_at <= now()
    and s.status <> 'expired';

  return query
  select
    s.user_id,
    s.plan,
    s.status,
    s.trial_used,
    s.invite_code_used,
    s.started_at,
    s.expires_at,
    s.current_period_end,
    s.last_payment_date,
    s.payment_gateway_id,
    s.invoice_history
  from public.subscriptions s
  where s.user_id = auth.uid()::text;
end;
$$;

create or replace function public.redeem_invite_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id text := auth.uid()::text;
  v_code public.invite_codes%rowtype;
  v_subscription public.subscriptions%rowtype;
  v_end timestamptz;
begin
  if v_user_id is null then
    raise exception 'Anda harus masuk terlebih dahulu';
  end if;

  select * into v_subscription
  from public.subscriptions
  where user_id = v_user_id
  for update;

  if not found then
    insert into public.subscriptions (
      user_id, plan, status, trial_used, invite_code_used,
      started_at, expires_at, current_period_end
    )
    values (
      v_user_id, 'trial_14d', 'trial_active', false, false,
      now(), now() + interval '7 days', now() + interval '7 days'
    )
    returning * into v_subscription;
  end if;

  if v_subscription.invite_code_used then
    return jsonb_build_object('success', false, 'message', 'Kode undangan hanya dapat digunakan satu kali seumur hidup.');
  end if;

  select * into v_code
  from public.invite_codes
  where upper(code) = upper(btrim(p_code))
  for update;

  if not found then
    return jsonb_build_object('success', false, 'message', 'Kode undangan tidak ditemukan.');
  end if;

  if v_code.is_used then
    return jsonb_build_object('success', false, 'message', 'Kode undangan sudah pernah digunakan.');
  end if;

  v_end := now() + interval '28 days';

  update public.invite_codes
  set is_used = true,
      used_by = v_user_id,
      used_at = now()
  where id = v_code.id;

  update public.subscriptions
  set plan = 'invite_code',
      status = 'invite_active',
      invite_code_used = true,
      started_at = now(),
      expires_at = v_end,
      current_period_end = v_end,
      payment_method = 'Invite Code',
      updated_at = now()
  where user_id = v_user_id;

  return jsonb_build_object(
    'success', true,
    'message', 'Kode undangan berhasil digunakan.',
    'expires_at', v_end,
    'duration_days', 28
  );
end;
$$;

create or replace function public.validate_invite_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code public.invite_codes%rowtype;
begin
  select * into v_code
  from public.invite_codes
  where upper(code) = upper(btrim(p_code))
  limit 1;

  if not found then
    return jsonb_build_object('success', false, 'message', 'Kode undangan tidak ditemukan.');
  end if;

  if v_code.is_used then
    return jsonb_build_object('success', false, 'message', 'Kode undangan sudah pernah digunakan.');
  end if;

  return jsonb_build_object(
    'success', true,
    'message', 'Kode undangan valid.',
    'duration_days', 28
  );
end;
$$;

grant execute on function public.validate_invite_code(text) to anon, authenticated;
grant execute on function public.redeem_invite_code(text) to authenticated;
grant execute on function public.get_my_subscription() to authenticated;

-- ----------------------------------------------------------------------------
-- 9. INDEX UNTUK PERFORMA QUERY
-- ----------------------------------------------------------------------------
create index if not exists idx_entries_date on public.schedule_entries (entry_date);
create index if not exists idx_entries_owner on public.schedule_entries (owner_id);
create index if not exists idx_attendance_date on public.attendance (entry_date);
create index if not exists idx_attendance_owner on public.attendance (owner_id);
create index if not exists idx_reminders_date on public.reminders (reminder_date);
create index if not exists idx_reminders_owner on public.reminders (owner_id);
create index if not exists idx_voice_memos_owner on public.voice_memos (owner_id);
create index if not exists idx_work_appraisals_owner on public.work_appraisals (owner_id);
create index if not exists idx_work_appraisals_role on public.work_appraisals (job_role);

-- ----------------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY (RLS) - Izinkan Akses Data
-- ----------------------------------------------------------------------------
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

drop policy if exists "Evidence profiles own or connected read" on public.work_evidence_profiles;
create policy "Evidence profiles own or connected read"
  on public.work_evidence_profiles for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));

drop policy if exists "Work evidence own or connected read" on storage.objects;
create policy "Work evidence own or connected read"
  on storage.objects for select
  using (
    bucket_id = 'work-evidence'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_team_connected(auth.uid()::text, (storage.foldername(name))[1])
    )
  );

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.schedule_entries enable row level security;
alter table public.attendance enable row level security;
alter table public.reminders enable row level security;
alter table public.ai_performance enable row level security;
alter table public.voice_memos enable row level security;
alter table public.work_appraisals enable row level security;

drop policy if exists "Allow all profiles access" on public.profiles;
drop policy if exists "Profiles own or connected read" on public.profiles;
create policy "Profiles own or connected read"
  on public.profiles for select
  using (
    owner_id = auth.uid()::text
    or public.is_team_connected(auth.uid()::text, owner_id)
  );

drop policy if exists "Allow access to projects" on public.projects;
drop policy if exists "Projects own or connected read" on public.projects;
create policy "Projects own or connected read"
  on public.projects for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "Projects owner insert" on public.projects;
create policy "Projects owner insert" on public.projects for insert with check (owner_id = auth.uid()::text);
drop policy if exists "Projects owner update" on public.projects;
create policy "Projects owner update" on public.projects for update using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);
drop policy if exists "Projects owner delete" on public.projects;
create policy "Projects owner delete" on public.projects for delete using (owner_id = auth.uid()::text);

drop policy if exists "Allow access to schedule_entries" on public.schedule_entries;
drop policy if exists "Entries own or connected read" on public.schedule_entries;
create policy "Entries own or connected read"
  on public.schedule_entries for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "Entries owner insert" on public.schedule_entries;
create policy "Entries owner insert" on public.schedule_entries for insert with check (owner_id = auth.uid()::text);
drop policy if exists "Entries owner update" on public.schedule_entries;
create policy "Entries owner update" on public.schedule_entries for update using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);
drop policy if exists "Entries owner delete" on public.schedule_entries;
create policy "Entries owner delete" on public.schedule_entries for delete using (owner_id = auth.uid()::text);

drop policy if exists "Allow access to attendance" on public.attendance;
drop policy if exists "Attendance own or connected read" on public.attendance;
create policy "Attendance own or connected read"
  on public.attendance for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "Attendance owner insert" on public.attendance;
create policy "Attendance owner insert" on public.attendance for insert with check (owner_id = auth.uid()::text);
drop policy if exists "Attendance owner update" on public.attendance;
create policy "Attendance owner update" on public.attendance for update using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);
drop policy if exists "Attendance owner delete" on public.attendance;
create policy "Attendance owner delete" on public.attendance for delete using (owner_id = auth.uid()::text);

drop policy if exists "Allow access to reminders" on public.reminders;
drop policy if exists "Reminders own or connected read" on public.reminders;
create policy "Reminders own or connected read"
  on public.reminders for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "Reminders owner insert" on public.reminders;
create policy "Reminders owner insert" on public.reminders for insert with check (owner_id = auth.uid()::text);
drop policy if exists "Reminders owner update" on public.reminders;
create policy "Reminders owner update" on public.reminders for update using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);
drop policy if exists "Reminders owner delete" on public.reminders;
create policy "Reminders owner delete" on public.reminders for delete using (owner_id = auth.uid()::text);

drop policy if exists "Allow access to ai_performance" on public.ai_performance;
drop policy if exists "AI own or connected read" on public.ai_performance;
create policy "AI own or connected read"
  on public.ai_performance for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "AI owner write" on public.ai_performance;
create policy "AI owner write" on public.ai_performance for all using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);

drop policy if exists "Allow access to voice_memos" on public.voice_memos;
drop policy if exists "Voice own or connected read" on public.voice_memos;
create policy "Voice own or connected read"
  on public.voice_memos for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "Voice owner write" on public.voice_memos;
create policy "Voice owner write" on public.voice_memos for all using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);

drop policy if exists "Allow access to work_appraisals" on public.work_appraisals;
drop policy if exists "Appraisals own or connected read" on public.work_appraisals;
create policy "Appraisals own or connected read"
  on public.work_appraisals for select
  using (owner_id = auth.uid()::text or public.is_team_connected(auth.uid()::text, owner_id));
drop policy if exists "Appraisals owner write" on public.work_appraisals;
create policy "Appraisals owner write" on public.work_appraisals for all using (owner_id = auth.uid()::text) with check (owner_id = auth.uid()::text);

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
