-- =========================================
-- StayAutomated CRM — Supabase Table Setup
-- =========================================
-- Run this in your Supabase SQL Editor:
-- Dashboard → SQL Editor → New Query → Paste & Run

-- 1. Create the deals table
create table if not exists public.deals (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  value       numeric default 0,
  stage       text not null default 'lead',
  contact     text default '',
  company     text default '',
  expected_close date,
  notes       text default '',
  priority    text default 'medium',
  created_at  timestamptz default now()
);

-- 2. Enable Row Level Security (required by Supabase)
alter table public.deals enable row level security;

-- 3. Allow public read/write access (open access for now)
--    For production, replace with auth-based policies
create policy "Allow public read access"
  on public.deals for select
  using (true);

create policy "Allow public insert access"
  on public.deals for insert
  with check (true);

create policy "Allow public update access"
  on public.deals for update
  using (true);

create policy "Allow public delete access"
  on public.deals for delete
  using (true);

-- 4. Enable realtime for the deals table
alter publication supabase_realtime add table public.deals;

-- =========================================
-- Contacts Table
-- =========================================

-- 5. Create the contacts table
create table if not exists public.contacts (
  id          uuid primary key default gen_random_uuid(),
  first_name  text not null,
  last_name   text not null,
  email       text default '',
  phone       text default '',
  company     text default '',
  title       text default '',
  notes       text default '',
  created_at  timestamptz default now()
);

-- 6. Enable Row Level Security
alter table public.contacts enable row level security;

-- 7. Allow public read/write access
create policy "Allow public read contacts"
  on public.contacts for select using (true);

create policy "Allow public insert contacts"
  on public.contacts for insert with check (true);

create policy "Allow public update contacts"
  on public.contacts for update using (true);

create policy "Allow public delete contacts"
  on public.contacts for delete using (true);

-- 8. Enable realtime for contacts
alter publication supabase_realtime add table public.contacts;
