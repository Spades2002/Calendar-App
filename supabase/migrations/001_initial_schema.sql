-- Little Doors: Initial Database Schema, Row Level Security & Private Storage
-- Run this migration in the Supabase SQL Editor or via `supabase db push`.

create extension if not exists pgcrypto;

-- 1. Calendars table
create table if not exists public.calendars (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  recipient_name text not null check (char_length(trim(recipient_name)) between 1 and 80),
  sender_name text not null check (char_length(trim(sender_name)) between 1 and 80),
  share_token text unique default encode(gen_random_bytes(24), 'hex'),
  is_sent boolean not null default false,
  sent_at timestamptz,
  recipient_timezone text,
  envelope_opened_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_calendars_creator_id on public.calendars(creator_id);
create index if not exists idx_calendars_share_token on public.calendars(share_token);

-- 2. Doors table (1..24 per calendar)
create table if not exists public.doors (
  id uuid primary key default gen_random_uuid(),
  calendar_id uuid not null references public.calendars(id) on delete cascade,
  door_number integer not null check (door_number between 1 and 24),
  content_type text not null default 'empty' check (
    content_type in ('empty', 'text', 'photo', 'video', 'voice_note', 'voucher')
  ),
  title text check (title is null or char_length(title) <= 120),
  text_content text check (text_content is null or char_length(text_content) <= 4000),
  voucher_code text check (voucher_code is null or char_length(voucher_code) <= 80),
  media_path text,
  media_mime text,
  media_size_bytes bigint not null default 0 check (media_size_bytes >= 0 and media_size_bytes <= 26214400),
  opened_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (calendar_id, door_number)
);

create index if not exists idx_doors_calendar_id on public.doors(calendar_id);

-- 3. Updated-at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_calendars_updated_at on public.calendars;
create trigger trg_calendars_updated_at
  before update on public.calendars
  for each row
  execute function public.set_updated_at();

drop trigger if exists trg_doors_updated_at on public.doors;
create trigger trg_doors_updated_at
  before update on public.doors
  for each row
  execute function public.set_updated_at();

-- 4. Automatically seed doors 1..24 whenever a new calendar is created
create or replace function public.seed_calendar_doors()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.doors (calendar_id, door_number, content_type)
  select new.id, d, 'empty'
  from generate_series(1, 24) as d
  on conflict (calendar_id, door_number) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_seed_calendar_doors on public.calendars;
create trigger trg_seed_calendar_doors
  after insert on public.calendars
  for each row
  execute function public.seed_calendar_doors();

-- 5. Enforce strict Row Level Security (creators access only their own calendars;
--    recipients never query Postgres directly and use the Edge Function instead)
alter table public.calendars enable row level security;
alter table public.doors enable row level security;

drop policy if exists "Creators can view their own calendars" on public.calendars;
create policy "Creators can view their own calendars"
  on public.calendars for select
  to authenticated
  using (auth.uid() = creator_id);

drop policy if exists "Creators can create their own calendars" on public.calendars;
create policy "Creators can create their own calendars"
  on public.calendars for insert
  to authenticated
  with check (auth.uid() = creator_id);

drop policy if exists "Creators can update their own calendars" on public.calendars;
create policy "Creators can update their own calendars"
  on public.calendars for update
  to authenticated
  using (auth.uid() = creator_id)
  with check (auth.uid() = creator_id);

drop policy if exists "Creators can delete their own calendars" on public.calendars;
create policy "Creators can delete their own calendars"
  on public.calendars for delete
  to authenticated
  using (auth.uid() = creator_id);

drop policy if exists "Creators can view doors in their calendars" on public.doors;
create policy "Creators can view doors in their calendars"
  on public.doors for select
  to authenticated
  using (
    exists (
      select 1 from public.calendars c
      where c.id = doors.calendar_id
        and c.creator_id = auth.uid()
    )
  );

drop policy if exists "Creators can insert doors in their calendars" on public.doors;
create policy "Creators can insert doors in their calendars"
  on public.doors for insert
  to authenticated
  with check (
    exists (
      select 1 from public.calendars c
      where c.id = doors.calendar_id
        and c.creator_id = auth.uid()
    )
  );

drop policy if exists "Creators can update doors in their calendars" on public.doors;
create policy "Creators can update doors in their calendars"
  on public.doors for update
  to authenticated
  using (
    exists (
      select 1 from public.calendars c
      where c.id = doors.calendar_id
        and c.creator_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.calendars c
      where c.id = doors.calendar_id
        and c.creator_id = auth.uid()
    )
  );

drop policy if exists "Creators can delete doors in their calendars" on public.doors;
create policy "Creators can delete doors in their calendars"
  on public.doors for delete
  to authenticated
  using (
    exists (
      select 1 from public.calendars c
      where c.id = doors.calendar_id
        and c.creator_id = auth.uid()
    )
  );

-- 6. Private Storage Bucket for photos, videos (<= 25 MB), and voice notes (<= 5 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'calendar-media',
  'calendar-media',
  false,
  26214400, -- 25 MiB hard bucket cap
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'audio/mpeg',
    'audio/mp4',
    'audio/webm',
    'audio/ogg',
    'audio/wav',
    'audio/aac'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 26214400;

-- Storage RLS: creators can only read/write/delete inside `${auth.uid()}/...`
drop policy if exists "Creators can read own media" on storage.objects;
create policy "Creators can read own media"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'calendar-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Creators can upload own media" on storage.objects;
create policy "Creators can upload own media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'calendar-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Creators can update own media" on storage.objects;
create policy "Creators can update own media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'calendar-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Creators can delete own media" on storage.objects;
create policy "Creators can delete own media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'calendar-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
