-- Each browser uploads only its delivery times and sound flags, never planner text.
create table if not exists public.reminder_push (
  id text primary key,
  code_id text not null,
  device_id text not null,
  mode text not null check (mode in ('supabase', 'stateless')),
  subscription jsonb not null,
  slots jsonb not null,
  next_at bigint,
  expires_at bigint not null,
  revision uuid not null default gen_random_uuid()
);
alter table public.reminder_push enable row level security;
revoke all on public.reminder_push from anon, authenticated;
grant select, insert, update, delete on public.reminder_push to service_role;
create index if not exists reminder_push_due on public.reminder_push(next_at);
create index if not exists reminder_push_owner on public.reminder_push(code_id, device_id);
