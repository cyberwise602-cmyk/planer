-- ============================================================================
-- MY 2027 — Migration 0004: Admin-Issued Access Codes
-- Server-only table (accessed strictly via SUPABASE_SERVICE_ROLE_KEY).
-- No anon/authenticated policies are created so clients cannot read/forge codes.
-- ============================================================================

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
  created_at timestamptz not null default timezone('utc', now()),
  last_used_at timestamptz
);

create index if not exists idx_access_codes_hash on public.access_codes(code_hash);
create index if not exists idx_access_codes_active on public.access_codes(is_active);

-- Enable RLS with NO public policies -> only service_role key can read/write
alter table public.access_codes enable row level security;
