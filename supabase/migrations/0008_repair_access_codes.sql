-- Run this file on its own in the project's Supabase SQL Editor if the original
-- 0004 access-code migration was skipped. Existing codes and devices are kept.
begin;

create table if not exists public.access_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  code_hash text not null unique,
  label text not null default 'مستخدمة جديدة',
  is_active boolean not null default true,
  max_uses smallint not null default 1 check (max_uses between 1 and 100),
  uses_count smallint not null default 0 check (uses_count >= 0),
  used_devices jsonb not null default '[]'::jsonb,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

-- Older installations may have only a subset of the metadata columns.
alter table public.access_codes
  add column if not exists label text not null default 'مستخدمة جديدة',
  add column if not exists max_uses smallint not null default 1 check (max_uses between 1 and 100),
  add column if not exists uses_count smallint not null default 0 check (uses_count >= 0),
  add column if not exists used_devices jsonb not null default '[]'::jsonb,
  add column if not exists expires_at timestamptz,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists last_used_at timestamptz;

create index if not exists idx_access_codes_active on public.access_codes(is_active);

create table if not exists public.revoked_signed_codes (
  code_id text primary key check (code_id ~ '^[a-f0-9]{10}$'),
  revoked_at timestamptz not null default now()
);

alter table public.access_codes enable row level security;
alter table public.revoked_signed_codes enable row level security;
revoke all on public.access_codes, public.revoked_signed_codes from public, anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.access_codes to service_role;
grant select, insert, update on public.revoked_signed_codes to service_role;

notify pgrst, 'reload schema';
commit;
