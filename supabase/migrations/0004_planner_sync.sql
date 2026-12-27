-- One private snapshot per authenticated user. Revision checks protect concurrent writers.
create table if not exists public.planner_snapshots (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null,
  collections jsonb not null check (jsonb_typeof(collections) = 'object')
);
alter table public.planner_snapshots enable row level security;
revoke all on public.planner_snapshots from public, anon;
grant select,insert,update,delete on public.planner_snapshots to authenticated;
create policy own_planner_snapshot on public.planner_snapshots for all to authenticated
using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
