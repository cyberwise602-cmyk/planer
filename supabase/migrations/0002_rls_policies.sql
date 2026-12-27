-- ============================================================================
-- MY 2027 — Migration 0002: Row-Level Security (RLS) & Private Storage
-- Least-privilege: Administrators CANNOT read private user journals, moods,
-- health records, cycle entries, spiritual reflections, finances, or letters.
-- ============================================================================

create or replace function public.is_admin(required_roles text[] default array['super_admin','content_admin','support_admin'])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = any(required_roles)
  );
$$;

-- User profile policies (own row; admin can see non-sensitive account count/role via RPC only)
alter table public.profiles enable row level security;
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id and role = 'user');
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));
drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = id);

-- Strictly private user-owned tables: auth.uid() = user_id ONLY (no admin bypass!)
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'user_preferences','enabled_modules','user_consents',
    'planner_years','life_areas','life_assessments','yearly_intentions',
    'goals','goal_milestones','projects','task_recurrences','tasks','task_subtasks',
    'calendar_events','quarterly_plans','monthly_plans','weekly_plans','daily_plans',
    'habits','habit_entries',
    'prayer_entries','quran_plans','quran_progress','memorization_entries',
    'adhkar_entries','dua_entries','ramadan_plans','fasting_entries','charity_entries',
    'journal_entries','gratitude_entries','mood_entries',
    'water_entries','sleep_entries','exercise_entries','meal_plans','cycle_entries','care_routines',
    'transactions','budgets','savings_goals','savings_contributions','subscriptions','debts','wishlists',
    'notes','books','courses','skills','focus_sessions',
    'vision_boards','vision_board_items','achievements','future_letters','memories',
    'challenges','challenge_entries','reviews',
    'notifications','attachments','ai_conversations','ai_action_proposals'
  ] loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('drop policy if exists "%s_own_all" on public.%I', tbl, tbl);
    execute format(
      'create policy "%s_own_all" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      tbl, tbl
    );
  end loop;
end $$;

-- Templates: user owns their own; everyone authenticated/anon can read public templates; content_admin manages public templates
alter table public.templates enable row level security;
drop policy if exists "templates_read" on public.templates;
create policy "templates_read" on public.templates for select
  using (is_public = true or auth.uid() = user_id or public.is_admin(array['super_admin','content_admin']));
drop policy if exists "templates_own_write" on public.templates;
create policy "templates_own_write" on public.templates for insert
  with check ((auth.uid() = user_id and is_public = false) or (user_id is null and is_public = true and public.is_admin(array['super_admin','content_admin'])));
drop policy if exists "templates_own_update" on public.templates;
create policy "templates_own_update" on public.templates for update
  using (auth.uid() = user_id or (is_public = true and public.is_admin(array['super_admin','content_admin'])));
drop policy if exists "templates_own_delete" on public.templates;
create policy "templates_own_delete" on public.templates for delete
  using (auth.uid() = user_id or (is_public = true and public.is_admin(array['super_admin','content_admin'])));

-- Public catalogs: read-only for all, write for content_admin/super_admin
do $$
declare
  tbl text;
begin
  foreach tbl in array array['stickers','public_quotes','subscription_plans','feature_flags','announcements','ramadan_config'] loop
    execute format('alter table public.%I enable row level security', tbl);
    execute format('drop policy if exists "%s_public_read" on public.%I', tbl, tbl);
    execute format('create policy "%s_public_read" on public.%I for select using (true)', tbl, tbl);
    execute format('drop policy if exists "%s_admin_write" on public.%I', tbl, tbl);
    execute format(
      'create policy "%s_admin_write" on public.%I for all using (public.is_admin(array[''super_admin'',''content_admin''])) with check (public.is_admin(array[''super_admin'',''content_admin'']))',
      tbl, tbl
    );
  end loop;
end $$;

-- User subscriptions: read own; server service role updates via webhook (or super_admin)
alter table public.user_subscriptions enable row level security;
drop policy if exists "user_subs_select_own" on public.user_subscriptions;
create policy "user_subs_select_own" on public.user_subscriptions for select
  using (auth.uid() = user_id or public.is_admin(array['super_admin','support_admin']));

-- Support requests: users submit/read their own; support_admin manages
alter table public.support_requests enable row level security;
drop policy if exists "support_insert" on public.support_requests;
create policy "support_insert" on public.support_requests for insert
  with check (auth.uid() is null or auth.uid() = user_id);
drop policy if exists "support_select" on public.support_requests;
create policy "support_select" on public.support_requests for select
  using (auth.uid() = user_id or public.is_admin(array['super_admin','support_admin']));
drop policy if exists "support_admin_update" on public.support_requests;
create policy "support_admin_update" on public.support_requests for update
  using (public.is_admin(array['super_admin','support_admin']));

-- Audit events: insert own events, admins can read audit events (no private contents stored)
alter table public.audit_events enable row level security;
drop policy if exists "audit_insert_own" on public.audit_events;
create policy "audit_insert_own" on public.audit_events for insert
  with check (auth.uid() = actor_id);
drop policy if exists "audit_read" on public.audit_events;
create policy "audit_read" on public.audit_events for select
  using (auth.uid() = actor_id or public.is_admin(array['super_admin']));

-- Anonymous aggregate statistics RPC for admin dashboard (zero PII, zero private content)
create or replace function public.admin_aggregate_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin(array['super_admin','support_admin','content_admin']) then
    raise exception 'Unauthorized';
  end if;

  return jsonb_build_object(
    'total_profiles', (select count(*) from public.profiles),
    'onboarding_completed', (select count(*) from public.profiles where onboarding_completed = true),
    'open_support_requests', (select count(*) from public.support_requests where status = 'open'),
    'public_templates', (select count(*) from public.templates where is_public = true),
    'active_quotes', (select count(*) from public.public_quotes where is_active = true)
  );
end;
$$;

-- Private storage bucket for user attachments/photos (never public!)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'user-private',
  'user-private',
  false,
  10485760,
  array['image/jpeg','image/png','image/webp','application/pdf']
)
on conflict (id) do nothing;

drop policy if exists "user_private_select" on storage.objects;
create policy "user_private_select" on storage.objects for select
  using (bucket_id = 'user-private' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "user_private_insert" on storage.objects;
create policy "user_private_insert" on storage.objects for insert
  with check (bucket_id = 'user-private' and auth.uid()::text = (storage.foldername(name))[1]);
drop policy if exists "user_private_delete" on storage.objects;
create policy "user_private_delete" on storage.objects for delete
  using (bucket_id = 'user-private' and auth.uid()::text = (storage.foldername(name))[1]);
