-- Legacy M27 codes are signed independently of public.access_codes.
-- Only the server's service role can read or record revocations.
create table if not exists public.revoked_signed_codes (
  code_id text primary key check (code_id ~ '^[a-f0-9]{10}$'),
  revoked_at timestamptz not null default now()
);

alter table public.revoked_signed_codes enable row level security;
