-- ============================================================================
-- MY 2027 — Migration 0005: Access-code sender metadata for support_requests
-- Safe additive migration (re-runnable).
-- ============================================================================

alter table public.support_requests
  add column if not exists sender_label text,
  add column if not exists access_code_id text;

create index if not exists idx_support_requests_created_at
  on public.support_requests(created_at desc);

create index if not exists idx_support_requests_status
  on public.support_requests(status);
