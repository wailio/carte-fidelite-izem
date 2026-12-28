-- =============================================================================
-- IZEM MOTORS PRIVILÈGE — Supabase PostgreSQL Schema
-- Execute this script in your Supabase SQL Editor when connecting a live DB.
-- Anonymous public REST access is blocked via Row Level Security; server API
-- routes access tables via SUPABASE_SERVICE_ROLE_KEY only.
-- =============================================================================

create extension if not exists "pgcrypto";

create table if not exists public.privilege_clients (
  id uuid primary key default gen_random_uuid(),
  member_number text not null unique,
  first_name text not null,
  last_name text not null,
  phone text not null,
  username text not null unique,
  password_hash text not null,
  level text not null default 'silver' check (level in ('silver', 'gold', 'platinum')),
  last_seen_level text not null default 'silver' check (last_seen_level in ('silver', 'gold', 'platinum')),
  manual_level boolean not null default false,
  past_rentals integer not null default 0 check (past_rentals >= 0),
  past_spending integer not null default 0 check (past_spending >= 0),
  google_review_status text not null default 'none' check (google_review_status in ('none', 'clicked', 'declared_published', 'private_feedback')),
  google_review_rating integer,
  google_review_comment text,
  google_review_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe additive migration if table already existed
alter table public.privilege_clients
  add column if not exists google_review_status text not null default 'none',
  add column if not exists google_review_rating integer,
  add column if not exists google_review_comment text,
  add column if not exists google_review_updated_at timestamptz;

create table if not exists public.privilege_rentals (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.privilege_clients(id) on delete cascade,
  car_name text not null,
  start_date text not null,
  end_date text not null,
  amount integer not null default 0 check (amount >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.privilege_points_entries (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.privilege_clients(id) on delete cascade,
  rental_id uuid references public.privilege_rentals(id) on delete set null,
  delta integer not null,
  note text not null default '',
  kind text not null check (kind in ('initial', 'rental', 'adjustment')),
  created_by text not null default 'admin',
  created_at timestamptz not null default now()
);

create table if not exists public.privilege_activity_log (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.privilege_clients(id) on delete set null,
  client_name text not null,
  member_number text not null,
  level text not null check (level in ('silver', 'gold', 'platinum')),
  action_type text not null,
  summary text not null,
  detail text not null default '',
  points_delta integer,
  old_balance integer,
  new_balance integer,
  admin_username text not null default 'admin',
  created_at timestamptz not null default now()
);

create index if not exists idx_privilege_clients_username on public.privilege_clients (username);
create index if not exists idx_privilege_clients_level on public.privilege_clients (level);
create index if not exists idx_privilege_rentals_client on public.privilege_rentals (client_id, created_at desc);
create index if not exists idx_privilege_points_client on public.privilege_points_entries (client_id, created_at desc);
create index if not exists idx_privilege_activity_created on public.privilege_activity_log (created_at desc);

alter table public.privilege_clients enable row level security;
alter table public.privilege_rentals enable row level security;
alter table public.privilege_points_entries enable row level security;
alter table public.privilege_activity_log enable row level security;
