-- ==============================================================================
-- PathFinder v2 — Complete Supabase Database Schema, RLS, Storage & Realtime
-- ==============================================================================
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- Safe to inspect and modify before running in production.
-- ==============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ==============================================================================
-- 1. SCHOOLS TABLE
-- ==============================================================================
create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

-- Seed starter schools (edit or add your own schools in Supabase Table Editor)
insert into public.schools (name) values
  ('Dubai International Academy'),
  ('GEMS World Academy'),
  ('Jumeirah College'),
  ('Repton School Dubai'),
  ('American School of Dubai'),
  ('British School Al Khubairat')
on conflict (name) do nothing;

-- ==============================================================================
-- 2. PROFILES TABLE (1-to-1 with auth.users)
-- ==============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null,
  name_lower text generated always as (lower(name)) stored,
  role text not null check (role in ('student', 'parent')),
  school text not null,
  grade text,
  company_name text,
  company_domain text,
  setup_complete boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_name_lower on public.profiles (name_lower text_pattern_ops);
create index if not exists idx_profiles_school on public.profiles (school);
create index if not exists idx_profiles_role on public.profiles (role);

-- ==============================================================================
-- 3. OPPORTUNITIES TABLE
-- ==============================================================================
create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  type text not null check (type in ('Internship', 'Job Shadowing')),
  duration text not null check (char_length(duration) between 1 and 60),
  location text not null default 'Remote' check (char_length(location) <= 120),
  spots integer not null default 1 check (spots between 1 and 50),
  description text not null default '' check (char_length(description) <= 2000),
  requirements text not null default '' check (char_length(requirements) <= 1000),
  posted_by uuid not null references public.profiles(id) on delete cascade,
  parent_name text not null,
  company_name text,
  school text not null,
  listing_status text not null default 'Open' check (listing_status in ('Open', 'Closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_opportunities_status_created on public.opportunities (listing_status, created_at desc);
create index if not exists idx_opportunities_posted_by on public.opportunities (posted_by);
create index if not exists idx_opportunities_school_type on public.opportunities (school, type);

-- ==============================================================================
-- 4. APPLICATIONS TABLE
-- ==============================================================================
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities(id) on delete cascade,
  opportunity_title text not null,
  student_id uuid not null references public.profiles(id) on delete cascade,
  student_name text not null,
  student_grade text,
  parent_id uuid not null references public.profiles(id) on delete cascade,
  parent_name text not null,
  q1 text not null check (char_length(q1) between 1 and 1000),
  q2 text not null check (char_length(q2) between 1 and 1000),
  cv_path text not null,
  status text not null default 'Pending' check (status in ('Pending', 'Accepted', 'Declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Prevent duplicate applications by the same student to the same opportunity
  constraint unique_student_opportunity unique (opportunity_id, student_id)
);

create index if not exists idx_applications_student on public.applications (student_id, created_at desc);
create index if not exists idx_applications_parent on public.applications (parent_id, status, created_at desc);
create index if not exists idx_applications_opp on public.applications (opportunity_id, status);

-- ==============================================================================
-- 5. MESSAGES TABLE
-- ==============================================================================
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  text text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now(),
  constraint no_self_messages check (sender_id <> receiver_id)
);

create index if not exists idx_messages_pair_created on public.messages (sender_id, receiver_id, created_at desc);
create index if not exists idx_messages_receiver_created on public.messages (receiver_id, created_at desc);

-- ==============================================================================
-- 6. UPDATED_AT TRIGGER FUNCTION
-- ==============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_opportunities_updated_at on public.opportunities;
create trigger trg_opportunities_updated_at
  before update on public.opportunities
  for each row execute function public.set_updated_at();

drop trigger if exists trg_applications_updated_at on public.applications;
create trigger trg_applications_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

-- ==============================================================================
-- 7. HELPER FUNCTION FOR RLS (prevents recursive profile lookups)
-- ==============================================================================
create or replace function public.get_my_profile()
returns table (role text, school text)
language sql
security definer
stable
set search_path = public
as $$
  select p.role, p.school
  from public.profiles p
  where p.id = auth.uid();
$$;

-- ==============================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.opportunities enable row level security;
alter table public.applications enable row level security;
alter table public.messages enable row level security;

-- SCHOOLS: anyone authenticated can read schools list
drop policy if exists "Authenticated users can read schools" on public.schools;
create policy "Authenticated users can read schools"
  on public.schools for select
  to authenticated
  using (true);

-- PROFILES:
-- Authenticated users can read profiles (needed for messaging search & display names)
drop policy if exists "Authenticated users can read profiles" on public.profiles;
create policy "Authenticated users can read profiles"
  on public.profiles for select
  to authenticated
  using (true);

-- Users can insert their own profile once during onboarding
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- Users can update their own profile, but CANNOT change their role after onboarding
drop policy if exists "Users can update own profile without changing role" on public.profiles;
create policy "Users can update own profile without changing role"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.get_my_profile() p)
  );

-- OPPORTUNITIES:
-- Parents see all their own listings; students see Open Job Shadowing listings
-- from any school, and Open Internship listings ONLY from their own school.
drop policy if exists "View eligible opportunities" on public.opportunities;
create policy "View eligible opportunities"
  on public.opportunities for select
  to authenticated
  using (
    posted_by = auth.uid()
    or (
      listing_status = 'Open'
      and (
        type = 'Job Shadowing'
        or school = (select p.school from public.get_my_profile() p)
      )
    )
  );

-- Only parents can create opportunities under their own user ID
drop policy if exists "Parents can insert opportunities" on public.opportunities;
create policy "Parents can insert opportunities"
  on public.opportunities for insert
  to authenticated
  with check (
    posted_by = auth.uid()
    and (select p.role from public.get_my_profile() p) = 'parent'
  );

-- Parents can update/delete their own opportunities
drop policy if exists "Parents can update own opportunities" on public.opportunities;
create policy "Parents can update own opportunities"
  on public.opportunities for update
  to authenticated
  using (posted_by = auth.uid())
  with check (posted_by = auth.uid());

drop policy if exists "Parents can delete own opportunities" on public.opportunities;
create policy "Parents can delete own opportunities"
  on public.opportunities for delete
  to authenticated
  using (posted_by = auth.uid());

-- APPLICATIONS:
-- Students see their own applications; parents see applications to their listings
drop policy if exists "View own or received applications" on public.applications;
create policy "View own or received applications"
  on public.applications for select
  to authenticated
  using (student_id = auth.uid() or parent_id = auth.uid());

-- Students can submit applications for eligible open opportunities
drop policy if exists "Students can create applications" on public.applications;
create policy "Students can create applications"
  on public.applications for insert
  to authenticated
  with check (
    student_id = auth.uid()
    and (select p.role from public.get_my_profile() p) = 'student'
    and exists (
      select 1 from public.opportunities o
      where o.id = opportunity_id
        and o.listing_status = 'Open'
        and (
          o.type = 'Job Shadowing'
          or o.school = (select p.school from public.get_my_profile() p)
        )
    )
  );

-- Parents can update status on applications for their own opportunities
drop policy if exists "Parents can update application status" on public.applications;
create policy "Parents can update application status"
  on public.applications for update
  to authenticated
  using (parent_id = auth.uid())
  with check (parent_id = auth.uid());

-- MESSAGES:
-- Users can only read messages they sent or received
drop policy if exists "Users can read own messages" on public.messages;
create policy "Users can read own messages"
  on public.messages for select
  to authenticated
  using (sender_id = auth.uid() or receiver_id = auth.uid());

-- Users can only send messages as themselves
drop policy if exists "Users can send messages as themselves" on public.messages;
create policy "Users can send messages as themselves"
  on public.messages for insert
  to authenticated
  with check (sender_id = auth.uid() and receiver_id <> auth.uid());

-- ==============================================================================
-- 9. PRIVATE STORAGE BUCKET FOR CVs
-- ==============================================================================
-- Create private bucket (public = false so CVs are NEVER exposed to the open web)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cvs', 'cvs', false, 5242880, array['application/pdf'])
on conflict (id) do update
set public = false,
    file_size_limit = 5242880,
    allowed_mime_types = array['application/pdf'];

-- Students can upload CVs strictly into their own user-ID folder: cvs/{auth.uid()}/...
drop policy if exists "Students upload own CVs" on storage.objects;
create policy "Students upload own CVs"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'cvs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Students can read their own CVs; parents read via server-verified signed URLs
drop policy if exists "Students read own CVs" on storage.objects;
create policy "Students read own CVs"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'cvs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ==============================================================================
-- 10. ENABLE SUPABASE REALTIME FOR MESSAGES & APPLICATIONS
-- ==============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'applications'
  ) then
    alter publication supabase_realtime add table public.applications;
  end if;
end $$;
