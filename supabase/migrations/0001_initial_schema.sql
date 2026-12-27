-- ============================================================================
-- MY 2027 — Personal Life Planner & Life Operating System
-- Migration 0001: Complete Normalized Database Schema
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper: auto-update updated_at timestamp
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================================
-- 1. CORE IDENTITY, ROLES & PREFERENCES
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'support_admin', 'content_admin', 'super_admin')),
  country text not null default 'DZ',
  city text not null default 'Algiers',
  timezone text not null default 'Africa/Algiers',
  latitude double precision default 36.7538,
  longitude double precision default 3.0588,
  preferred_language text not null default 'ar' check (preferred_language in ('ar', 'en', 'fr')),
  preferred_currency text not null default 'DZD',
  first_day_of_week smallint not null default 6 check (first_day_of_week between 0 and 6), -- 6 = Saturday
  date_format text not null default 'DD/MM/YYYY',
  show_hijri boolean not null default true,
  hijri_offset_days smallint not null default 0 check (hijri_offset_days between -3 and 3),
  active_year smallint not null default 2027 check (active_year between 2020 and 2100),
  word_of_the_year text,
  onboarding_completed boolean not null default false,
  onboarding_step smallint not null default 1 check (onboarding_step between 1 and 12),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme_id text not null default 'botanical',
  color_mode text not null default 'light' check (color_mode in ('light', 'dark', 'system')),
  ramadan_theme_enabled boolean not null default false,
  custom_theme jsonb not null default '{"primary":"#6F8B74","secondary":"#B8C8B1","accent":"#D6B98C","background":"#F8F7F2","surface":"#FFFFFF","font":"ibm-plex-sans-arabic","cardStyle":"soft"}'::jsonb,
  font_family text not null default 'ibm-plex-sans-arabic',
  card_style text not null default 'soft' check (card_style in ('soft', 'bordered', 'flat', 'elevated')),
  planner_cover text not null default 'botanical-leaf',
  daily_layout text not null default 'structured' check (daily_layout in ('structured', 'minimal')),
  dashboard_layout jsonb not null default '[]'::jsonb,
  nav_shortcuts jsonb not null default '["dashboard","calendar","quick_add","goals","more"]'::jsonb,
  gamification_enabled boolean not null default true,
  reduced_motion boolean not null default false,
  search_include_sensitive jsonb not null default '{"journal":false,"health":false,"cycle":false,"spiritual":false,"finance":false}'::jsonb,
  notification_settings jsonb not null default '{"enabled":false,"quietStart":"22:00","quietEnd":"07:00","categories":{"tasks":true,"calendar":true,"habits":true,"prayers":false,"water":false,"reviews":true,"bills":true,"letters":true,"deadlines":true}}'::jsonb,
  prayer_settings jsonb not null default '{"method":"MuslimWorldLeague","madhab":"Shafi","adjustments":{"fajr":0,"dhuhr":0,"asr":0,"maghrib":0,"isha":0}}'::jsonb,
  privacy_lock_hash text,
  privacy_lock_salt text,
  privacy_lock_modules jsonb not null default '["journal","cycle","dua"]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.enabled_modules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module_key text not null,
  enabled boolean not null default true,
  sort_order smallint not null default 0,
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, module_key)
);

create table if not exists public.user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scope text not null check (scope in ('ai_core','ai_journal','ai_health','ai_finance','ai_spiritual','ai_cycle','cycle_module','push_notifications','analytics_anonymous')),
  granted boolean not null default false,
  granted_at timestamptz,
  revoked_at timestamptz,
  policy_version text not null default '1.0',
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, scope)
);

-- ============================================================================
-- 2. PLANNER YEARS, ONBOARDING, LIFE AREAS & ASSESSMENTS
-- ============================================================================

create table if not exists public.planner_years (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year smallint not null check (year between 2020 and 2100),
  word_of_year text,
  vision_statement text,
  who_am_i_today jsonb not null default '{}'::jsonb,
  who_i_want_to_become text,
  leaving_behind jsonb not null default '[]'::jsonb,
  welcoming jsonb not null default '[]'::jsonb,
  bucket_list jsonb not null default '[]'::jsonb,
  wishes_27 jsonb not null default '[]'::jsonb,
  annual_budget numeric(14,2) default 0,
  budget_currency text not null default 'DZD',
  reading_goal_books smallint default 12,
  spiritual_goals jsonb not null default '[]'::jsonb,
  annual_reflection text,
  is_archived boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, year)
);

create table if not exists public.life_areas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  area_key text not null,
  label_ar text not null,
  label_en text not null,
  label_fr text not null,
  color text not null default '#6F8B74',
  icon text not null default 'sparkles',
  selected boolean not null default true,
  sort_order smallint not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, area_key)
);

create table if not exists public.life_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year smallint not null,
  period_label text not null default 'baseline',
  assessed_on date not null default current_date,
  scores jsonb not null default '{}'::jsonb, -- { "faith": 8, "health": 6, ... } (1..10)
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.yearly_intentions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year smallint not null,
  title text not null,
  category text,
  kind text not null default 'intention' check (kind in ('intention', 'value', 'leave_behind', 'welcome')),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 3. PLANNING HIERARCHY: GOALS, PROJECTS, TASKS, CALENDAR & PLANS
-- ============================================================================

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year smallint not null default 2027,
  quarter smallint check (quarter between 1 and 4),
  parent_goal_id uuid references public.goals(id) on delete set null,
  category text not null default 'personal_development',
  title text not null,
  description text,
  motivation text,
  why_it_matters text,
  first_step text,
  start_date date,
  deadline date,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  status text not null default 'active' check (status in ('draft', 'active', 'paused', 'completed', 'archived', 'abandoned')),
  measurement_type text not null default 'percentage' check (measurement_type in ('percentage','number','currency','duration','milestones','binary','custom')),
  current_value numeric(14,2) not null default 0,
  target_value numeric(14,2) not null default 100,
  unit text,
  currency text,
  auto_progress boolean not null default true,
  expected_obstacles text,
  required_resources text,
  success_criteria text,
  personal_reward text,
  cover_image text,
  reflection_notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.goals(id) on delete cascade,
  title text not null,
  due_date date,
  completed boolean not null default false,
  completed_at timestamptz,
  sort_order smallint not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  name text not null,
  description text,
  cover_image text,
  color text not null default '#6F8B74',
  status text not null default 'planning' check (status in ('planning', 'active', 'paused', 'completed', 'archived')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  start_date date,
  deadline date,
  budget numeric(14,2),
  currency text not null default 'DZD',
  notes text,
  milestones jsonb not null default '[]'::jsonb,
  template_key text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.task_recurrences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  frequency text not null check (frequency in ('daily', 'weekly', 'monthly', 'yearly', 'weekdays', 'custom')),
  interval_count smallint not null default 1 check (interval_count >= 1),
  days_of_week smallint[] default '{}',
  day_of_month smallint check (day_of_month between 1 and 31),
  end_date date,
  rrule text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  milestone_id uuid references public.goal_milestones(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  recurrence_id uuid references public.task_recurrences(id) on delete set null,
  title text not null,
  description text,
  start_date date,
  due_date date,
  due_time time,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  eisenhower_quadrant text check (eisenhower_quadrant in ('do_first', 'schedule', 'delegate', 'eliminate')),
  status text not null default 'todo' check (status in ('inbox', 'todo', 'in_progress', 'completed', 'archived')),
  is_top_three boolean not null default false,
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes >= 0),
  actual_minutes integer check (actual_minutes is null or actual_minutes >= 0),
  category text,
  tags text[] not null default '{}',
  notes text,
  reminder_at timestamptz,
  completed_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.task_subtasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  title text not null,
  completed boolean not null default false,
  sort_order smallint not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  category text not null default 'personal',
  color text not null default '#6F8B74',
  start_at timestamptz not null,
  end_at timestamptz not null,
  all_day boolean not null default false,
  timezone text not null default 'Africa/Algiers',
  location text,
  rrule text,
  reminder_minutes integer,
  prayer_anchor text check (prayer_anchor is null or prayer_anchor in ('fajr','dhuhr','asr','maghrib','isha')),
  prayer_offset_minutes integer,
  is_birthday boolean not null default false,
  external_uid text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (end_at >= start_at)
);

create table if not exists public.quarterly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year smallint not null,
  quarter smallint not null check (quarter between 1 and 4),
  priorities jsonb not null default '[]'::jsonb,
  financial_target numeric(14,2) default 0,
  currency text not null default 'DZD',
  focus_habits jsonb not null default '[]'::jsonb,
  reflection text,
  review_summary text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, year, quarter)
);

create table if not exists public.monthly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year smallint not null,
  month smallint not null check (month between 1 and 12),
  intentions jsonb not null default '[]'::jsonb,
  main_goals jsonb not null default '[]'::jsonb,
  important_dates jsonb not null default '[]'::jsonb,
  budget numeric(14,2) default 0,
  currency text not null default 'DZD',
  reading_list jsonb not null default '[]'::jsonb,
  reflection text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, year, month)
);

create table if not exists public.weekly_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null,
  priorities jsonb not null default '[]'::jsonb,
  spiritual_goals jsonb not null default '[]'::jsonb,
  personal_appointment text,
  exercise_schedule jsonb not null default '[]'::jsonb,
  spending_target numeric(14,2) default 0,
  reflection text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, week_start)
);

create table if not exists public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_date date not null,
  top_three jsonb not null default '[]'::jsonb,
  time_blocks jsonb not null default '[]'::jsonb,
  layout_mode text not null default 'structured' check (layout_mode in ('structured','minimal')),
  intention text,
  reflection text,
  daily_note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, plan_date)
);

-- ============================================================================
-- 4. HABITS
-- ============================================================================

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  title text not null,
  description text,
  category text not null default 'personal',
  habit_kind text not null default 'positive' check (habit_kind in ('positive','reduction','quantitative')),
  frequency text not null default 'daily' check (frequency in ('daily','weekly','monthly','weekdays','custom')),
  target_days smallint[] not null default '{0,1,2,3,4,5,6}',
  target_count numeric(10,2) not null default 1,
  unit text,
  difficulty text not null default 'medium' check (difficulty in ('easy','medium','hard')),
  stack_after text,
  reminder_time time,
  rest_days smallint[] not null default '{}',
  color text not null default '#6F8B74',
  icon text not null default 'check-circle',
  is_archived boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.habit_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  entry_date date not null,
  status text not null default 'completed' check (status in ('completed','skipped','rest','missed','partial')),
  value numeric(10,2) not null default 1,
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, habit_id, entry_date)
);

-- ============================================================================
-- 5. SPIRITUAL PLANNER & RAMADAN
-- ============================================================================

create table if not exists public.prayer_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  prayer_key text not null check (prayer_key in ('fajr','dhuhr','asr','maghrib','isha','sunnah_fajr','sunnah_dhuhr','sunnah_maghrib','sunnah_isha','witr','duha','qiyam','taraweeh')),
  status text not null default 'not_recorded' check (status in ('completed','not_recorded','excused','not_applicable')),
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, entry_date, prayer_key)
);

create table if not exists public.quran_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  plan_type text not null default 'khatmah' check (plan_type in ('khatmah','memorization','revision','ramadan')),
  start_date date not null default current_date,
  target_end_date date,
  daily_pages_target smallint not null default 4 check (daily_pages_target between 1 and 604),
  completed_juz smallint[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.quran_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id uuid references public.quran_plans(id) on delete set null,
  entry_date date not null default current_date,
  surah_number smallint check (surah_number between 1 and 114),
  juz_number smallint check (juz_number between 1 and 30),
  pages_read smallint not null default 0 check (pages_read between 0 and 604),
  verse_text text,
  verse_ref text,
  reflection text,
  lesson text,
  action_step text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.memorization_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  surah_number smallint not null check (surah_number between 1 and 114),
  status text not null default 'in_progress' check (status in ('planned','in_progress','memorized','revising')),
  from_ayah smallint,
  to_ayah smallint,
  next_revision_date date,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, surah_number)
);

create table if not exists public.adhkar_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  category text not null check (category in ('morning','evening','sleep','custom')),
  dhikr_key text not null,
  completed_count integer not null default 0,
  target_count integer not null default 1,
  completed boolean not null default false,
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, entry_date, category, dhikr_key)
);

create table if not exists public.dua_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  category text not null default 'personal',
  entry_date date not null default current_date,
  notes text,
  reflection text,
  status text not null default 'active' check (status in ('active','answered','archived')),
  answered_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.ramadan_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year smallint not null default 2027,
  start_date date not null default '2027-02-08',
  duration_days smallint not null default 30 check (duration_days in (29, 30)),
  intentions jsonb not null default '[]'::jsonb,
  iftar_meals jsonb not null default '[]'::jsonb,
  suhoor_meals jsonb not null default '[]'::jsonb,
  grocery_list jsonb not null default '[]'::jsonb,
  budget numeric(14,2) default 0,
  currency text not null default 'DZD',
  family_activities jsonb not null default '[]'::jsonb,
  last_ten_nights jsonb not null default '[]'::jsonb,
  eid_prep jsonb not null default '[]'::jsonb,
  memories jsonb not null default '[]'::jsonb,
  post_reflection text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, year)
);

create table if not exists public.fasting_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  fast_type text not null default 'ramadan' check (fast_type in ('ramadan','voluntary','makeup')),
  status text not null default 'not_recorded' check (status in ('fasted','excused','not_recorded','intended')),
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, entry_date)
);

create table if not exists public.charity_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  amount numeric(14,2),
  currency text not null default 'DZD',
  kind text not null default 'sadaqah' check (kind in ('sadaqah','zakat','fitr','non_monetary')),
  description text,
  is_ramadan boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 6. MENTAL WELLNESS, JOURNAL, MOOD GARDEN & GRATITUDE
-- ============================================================================

create table if not exists public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  template_type text not null default 'free' check (template_type in ('free','brain_dump','circle_of_control','emotional','morning','evening','unsent_letter','boundaries','self_compassion','difficult_day','rest_day','lessons','positive_memory','weekly_reflection')),
  title text,
  content text not null default '',
  structured_data jsonb not null default '{}'::jsonb,
  emotion text,
  emotion_intensity smallint check (emotion_intensity is null or emotion_intensity between 1 and 10),
  triggers text,
  what_helped text,
  what_i_need text,
  is_private boolean not null default true,
  tags text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.gratitude_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  period text not null default 'daily' check (period in ('daily','weekly')),
  items jsonb not null default '[]'::jsonb,
  good_thing text,
  self_appreciation text,
  best_moment text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.mood_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  mood_key text not null,
  mood_label text,
  color text not null default '#6F8B74',
  intensity smallint check (intensity is null or intensity between 1 and 5),
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, entry_date)
);

-- ============================================================================
-- 7. HEALTH, FITNESS, CYCLE & SELF-CARE
-- ============================================================================

create table if not exists public.water_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  amount_ml integer not null check (amount_ml > 0 and amount_ml <= 5000),
  daily_target_ml integer not null default 2000,
  serving_ml integer not null default 250,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.sleep_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null,
  bedtime time not null,
  wake_time time not null,
  duration_minutes integer not null check (duration_minutes >= 0 and duration_minutes <= 1440),
  quality smallint check (quality between 1 and 5),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, entry_date)
);

create table if not exists public.exercise_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  activity_type text not null default 'walking',
  title text,
  duration_minutes integer not null default 0 check (duration_minutes >= 0),
  is_rest_day boolean not null default false,
  is_outdoor boolean not null default false,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_date date not null,
  meal_type text not null check (meal_type in ('breakfast','lunch','dinner','snack','iftar','suhoor')),
  title text not null,
  ingredients jsonb not null default '[]'::jsonb,
  recipe_notes text,
  is_saved_recipe boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.cycle_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  start_date date not null,
  end_date date,
  symptoms text[] not null default '{}',
  flow_level text check (flow_level is null or flow_level in ('light','medium','heavy','spotting')),
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.care_routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  routine_type text not null check (routine_type in ('skincare_am','skincare_pm','hair_care','weekly_self_care','hygiene','product','appointment')),
  title text not null,
  steps jsonb not null default '[]'::jsonb,
  schedule text,
  reminder_date date,
  notes text,
  completed_dates text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 8. FINANCIAL PLANNER
-- ============================================================================

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('income','expense','transfer')),
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'DZD',
  category text not null default 'general',
  description text,
  tx_date date not null default current_date,
  payment_method text not null default 'cash',
  is_recurring boolean not null default false,
  recurrence_interval text,
  notes text,
  attachment_path text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year smallint not null,
  month smallint not null check (month between 1 and 12),
  category text not null default '__total__',
  currency text not null default 'DZD',
  planned_amount numeric(14,2) not null check (planned_amount >= 0),
  alert_threshold_pct smallint not null default 80 check (alert_threshold_pct between 1 and 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, year, month, category, currency)
);

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric(14,2) not null check (target_amount > 0),
  saved_amount numeric(14,2) not null default 0 check (saved_amount >= 0),
  currency text not null default 'DZD',
  deadline date,
  challenge_type text check (challenge_type is null or challenge_type in ('30_day','52_week','no_spend','emergency_fund','custom')),
  color text not null default '#6F8B74',
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  savings_goal_id uuid not null references public.savings_goals(id) on delete cascade,
  amount numeric(14,2) not null,
  currency text not null default 'DZD',
  contributed_on date not null default current_date,
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'DZD',
  billing_cycle text not null default 'monthly' check (billing_cycle in ('weekly','monthly','quarterly','yearly')),
  next_due_date date not null,
  category text default 'subscription',
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  direction text not null default 'i_owe' check (direction in ('i_owe','owed_to_me')),
  total_amount numeric(14,2) not null check (total_amount >= 0),
  paid_amount numeric(14,2) not null default 0 check (paid_amount >= 0),
  currency text not null default 'DZD',
  due_date date,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  estimated_cost numeric(14,2) default 0,
  currency text not null default 'DZD',
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  purchased boolean not null default false,
  url text,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 9. SECOND BRAIN, LIBRARY, LEARNING & FOCUS
-- ============================================================================

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid references public.goals(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  content text not null default '',
  folder text not null default 'inbox',
  template_type text default 'general',
  tags text[] not null default '{}',
  links text[] not null default '{}',
  is_favorite boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  author text,
  category text default 'general',
  cover_color text default '#6F8B74',
  cover_url text,
  total_pages integer not null default 0 check (total_pages >= 0),
  pages_read integer not null default 0 check (pages_read >= 0),
  status text not null default 'want_to_read' check (status in ('want_to_read','reading','completed','paused')),
  start_date date,
  completion_date date,
  rating smallint check (rating is null or rating between 1 and 5),
  notes text,
  quotes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  provider text,
  total_lessons integer not null default 0 check (total_lessons >= 0),
  completed_lessons integer not null default 0 check (completed_lessons >= 0),
  status text not null default 'planned' check (status in ('planned','active','completed','paused')),
  completion_date date,
  notes text,
  certificate_path text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text,
  level smallint not null default 1 check (level between 1 and 10),
  milestones jsonb not null default '[]'::jsonb,
  resources jsonb not null default '[]'::jsonb,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  mode text not null default 'pomodoro' check (mode in ('pomodoro','custom','deep_work','short_break','long_break')),
  planned_minutes integer not null check (planned_minutes > 0),
  actual_minutes integer not null default 0 check (actual_minutes >= 0),
  started_at timestamptz not null,
  ended_at timestamptz,
  completed boolean not null default false,
  notes text,
  created_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 10. CREATIVE, MEMORIES, CHALLENGES & REVIEWS
-- ============================================================================

create table if not exists public.vision_boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'لوحة رؤيتي 2027',
  year smallint not null default 2027,
  layout_mode text not null default 'grid' check (layout_mode in ('grid','freeform')),
  background text not null default '#F8F7F2',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.vision_board_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  board_id uuid not null references public.vision_boards(id) on delete cascade,
  item_type text not null check (item_type in ('text','quote','goal','sticker','image','color')),
  category text not null default 'personal_growth',
  content text not null default '',
  color text default '#E7EFE5',
  x double precision not null default 0,
  y double precision not null default 0,
  width double precision not null default 220,
  height double precision not null default 140,
  z_index integer not null default 1,
  rotation double precision not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  achieved_on date not null default current_date,
  category text not null default 'personal',
  reflection text,
  photo_path text,
  note_color text not null default '#F5E7C8',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.future_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null,
  letter_kind text not null default 'end_of_year' check (letter_kind in ('end_of_year','birthday','milestone','custom')),
  unlock_date date not null default '2027-12-31',
  unlocked_early_at timestamptz,
  attachment_path text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  memory_date date not null default current_date,
  description text,
  location text,
  mood text,
  tags text[] not null default '{}',
  photos jsonb not null default '[]'::jsonb,
  stickers jsonb not null default '[]'::jsonb,
  background text not null default '#F8F7F2',
  is_favorite boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year smallint not null default 2027,
  month smallint check (month between 1 and 12),
  title text not null,
  description text,
  duration_days smallint not null default 30 check (duration_days between 1 and 366),
  daily_action text,
  start_date date not null default current_date,
  reflection text,
  is_custom boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.challenge_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  entry_date date not null,
  status text not null default 'completed' check (status in ('completed','rest','skipped')),
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, challenge_id, entry_date)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  review_type text not null check (review_type in ('daily','weekly','monthly','quarterly','mid_year','annual')),
  period_key text not null,
  answers jsonb not null default '{}'::jsonb,
  ai_summary text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, review_type, period_key)
);

-- ============================================================================
-- 11. CATALOGS, AI, NOTIFICATIONS, BILLING & ADMIN
-- ============================================================================

create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade, -- null = system public template
  category text not null,
  title_ar text not null,
  title_en text not null,
  title_fr text not null,
  description_ar text,
  description_en text,
  description_fr text,
  payload jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  is_premium boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.stickers (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  key text unique not null,
  label_ar text not null,
  label_en text not null,
  label_fr text not null,
  svg_key text not null,
  is_premium boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.public_quotes (
  id uuid primary key default gen_random_uuid(),
  text_ar text not null,
  text_en text not null,
  text_fr text not null,
  category text not null default 'encouragement',
  is_original boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null,
  title text not null,
  body text,
  scheduled_for timestamptz,
  read_at timestamptz,
  link_path text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.attachments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null,
  entity_id uuid not null,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  byte_size bigint not null check (byte_size >= 0 and byte_size <= 26214400),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'محادثة تخطيط',
  messages jsonb not null default '[]'::jsonb,
  scopes_used text[] not null default '{}',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.ai_action_proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.ai_conversations(id) on delete set null,
  provider text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','applied','failed')),
  summary text not null,
  actions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  decided_at timestamptz
);

create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name_ar text not null,
  name_en text not null,
  name_fr text not null,
  price_monthly_dzd numeric(12,2) not null default 0,
  price_yearly_dzd numeric(12,2) not null default 0,
  price_monthly_usd numeric(10,2) not null default 0,
  price_yearly_usd numeric(10,2) not null default 0,
  price_monthly_eur numeric(10,2) not null default 0,
  price_yearly_eur numeric(10,2) not null default 0,
  lifetime_usd numeric(10,2),
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.user_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade unique,
  plan_slug text not null default 'free' references public.subscription_plans(slug),
  status text not null default 'active' check (status in ('trialing','active','past_due','canceled','expired')),
  billing_provider text,
  external_subscription_id text,
  current_period_end timestamptz,
  promo_code text,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.feature_flags (
  key text primary key,
  enabled boolean not null default true,
  description text,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text not null,
  title_fr text not null,
  body_ar text,
  body_en text,
  body_fr text,
  is_active boolean not null default true,
  published_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.ramadan_config (
  year smallint primary key,
  provisional_start_date date not null,
  duration_days smallint not null default 30 check (duration_days in (29, 30)),
  is_confirmed boolean not null default false,
  note_ar text,
  note_en text,
  note_fr text,
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open','in_progress','resolved','closed')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null,
  resource_type text not null,
  resource_id text,
  metadata jsonb not null default '{}'::jsonb, -- NEVER store private journal/health/finance payloads
  created_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 12. INDEXES FOR MOBILE & ANALYTICS PERFORMANCE
-- ============================================================================

create index if not exists idx_tasks_user_due on public.tasks (user_id, due_date) where deleted_at is null;
create index if not exists idx_tasks_user_status on public.tasks (user_id, status) where deleted_at is null;
create index if not exists idx_goals_user_year on public.goals (user_id, year);
create index if not exists idx_calendar_user_start on public.calendar_events (user_id, start_at);
create index if not exists idx_habit_entries_user_date on public.habit_entries (user_id, entry_date);
create index if not exists idx_prayer_entries_user_date on public.prayer_entries (user_id, entry_date);
create index if not exists idx_mood_entries_user_date on public.mood_entries (user_id, entry_date);
create index if not exists idx_transactions_user_date on public.transactions (user_id, tx_date);
create index if not exists idx_journal_user_date on public.journal_entries (user_id, entry_date);
create index if not exists idx_notes_user_updated on public.notes (user_id, updated_at desc);
create index if not exists idx_notifications_user_unread on public.notifications (user_id) where read_at is null;
create index if not exists idx_audit_events_created on public.audit_events (created_at desc);

-- ============================================================================
-- 13. NEW USER PROVISIONING TRIGGER
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.user_subscriptions (user_id, plan_slug, status)
  values (new.id, 'free', 'active')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Attach updated_at triggers
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles','user_preferences','enabled_modules','user_consents',
    'planner_years','life_areas','life_assessments','yearly_intentions',
    'goals','goal_milestones','projects','tasks','task_subtasks',
    'calendar_events','quarterly_plans','monthly_plans','weekly_plans',
    'daily_plans','habits','habit_entries','prayer_entries','quran_plans',
    'quran_progress','memorization_entries','adhkar_entries','dua_entries',
    'ramadan_plans','fasting_entries','charity_entries','journal_entries',
    'gratitude_entries','mood_entries','sleep_entries','exercise_entries',
    'meal_plans','cycle_entries','care_routines','transactions','budgets',
    'savings_goals','subscriptions','debts','wishlists','notes','books',
    'courses','skills','vision_boards','vision_board_items','achievements',
    'future_letters','memories','challenges','reviews','templates',
    'ai_conversations','user_subscriptions','support_requests'
  ] loop
    execute format('drop trigger if exists trg_updated_at on public.%I', tbl);
    execute format('create trigger trg_updated_at before update on public.%I for each row execute procedure public.handle_updated_at()', tbl);
  end loop;
end $$;
