-- Studio HATCH — event tracking & loyalty foundation
-- Run in Supabase Dashboard > SQL Editor. Depends on public.profiles and
-- public.is_admin() from the main schema (studio-hatch/supabase/schema.sql).

-- 1) Generic event stream (web + app behavioral data)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  person_id uuid references public.profiles(id) on delete set null,
  anonymous_id text,                 -- for not-yet-logged-in visitors
  event_type text not null,          -- 'page_view','time_on_page','exhibition_visit',...
  properties jsonb not null default '{}',
  source text default 'web',         -- 'web' | 'app'
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (person_id is not null or anonymous_id is not null)
);
create index if not exists events_person_idx on public.events(person_id);
create index if not exists events_type_idx on public.events(event_type);
create index if not exists events_occurred_idx on public.events(occurred_at);

-- 2) Loyalty points ledger (append-only; source of truth for points)
create table if not exists public.points_ledger (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.profiles(id) on delete cascade,
  delta integer not null,            -- +50 earned, -100 redeemed
  reason text not null,              -- 'exhibition_visit','signup_bonus',...
  ref_type text,                     -- 'exhibition','event',...
  ref_id text,
  created_at timestamptz not null default now()
);
create index if not exists points_person_idx on public.points_ledger(person_id);

-- 3) Current points balance per person (derived -> always correct)
create or replace view public.person_points
with (security_invoker = true) as
  select person_id, coalesce(sum(delta), 0)::int as points
  from public.points_ledger
  group by person_id;

-- 4) Row Level Security
alter table public.events enable row level security;
alter table public.points_ledger enable row level security;

-- events: anyone may write behavioral events; only admins can read them
drop policy if exists "events insert" on public.events;
create policy "events insert" on public.events for insert with check (true);
drop policy if exists "events admin read" on public.events;
create policy "events admin read" on public.events for select using (public.is_admin());

-- points_ledger: users can READ their own balance/history, but can NEVER write.
-- Earning points (QR visit, etc.) happens only via an Edge Function using the
-- service role, which bypasses RLS — so users cannot grant themselves points.
drop policy if exists "points self read" on public.points_ledger;
create policy "points self read" on public.points_ledger for select
  using (auth.uid() = person_id or public.is_admin());
drop policy if exists "points admin write" on public.points_ledger;
create policy "points admin write" on public.points_ledger for all
  using (public.is_admin()) with check (public.is_admin());
