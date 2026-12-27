-- ============================================================================
-- MY 2027 — Migration 0003: Public Catalog Seeds
-- Only public non-personal content. Original quotes (not falsely attributed).
-- Provisional Ramadan 2027 start date clearly marked as unconfirmed.
-- ============================================================================

insert into public.subscription_plans (slug, name_ar, name_en, name_fr, price_monthly_dzd, price_yearly_dzd, price_monthly_usd, price_yearly_usd, price_monthly_eur, price_yearly_eur, lifetime_usd, features)
values
  (
    'free',
    'المجانية',
    'Free',
    'Gratuit',
    0, 0, 0, 0, 0, 0, null,
    '["basic_planner","calendar","tasks","goals","habits","basic_spiritual","journal","basic_finance","limited_themes","basic_reports"]'::jsonb
  ),
  (
    'premium',
    'بريميوم',
    'Premium',
    'Premium',
    790, 6900, 4.99, 39.99, 4.49, 35.99, 99.00,
    '["all_free","ai_assistant","all_themes","advanced_reports","extended_templates","advanced_customization","advanced_exports","expanded_storage","premium_stickers","integrations"]'::jsonb
  )
on conflict (slug) do nothing;

insert into public.ramadan_config (year, provisional_start_date, duration_days, is_confirmed, note_ar, note_en, note_fr)
values (
  2027,
  '2027-02-08',
  30,
  false,
  'تاريخ تقديري يعتمد على رؤية الهلال والإعلان الرسمي المحلي. يمكنك تعديله في الإعدادات.',
  'Provisional estimate subject to moon sighting and local official announcements. Configurable in settings.',
  'Date provisoire soumise à l''observation lunaire et aux annonces officielles locales. Configurable dans les paramètres.'
)
on conflict (year) do nothing;

insert into public.feature_flags (key, enabled, description) values
  ('ai_assistant', true, 'Enable server-side AI planning assistant when provider credentials are configured'),
  ('ramadan_mode', true, 'Enable seasonal Ramadan planner and optional visual theme'),
  ('billing_checkout', false, 'Requires live payment provider credentials before enabling real charges'),
  ('web_push', true, 'Opt-in browser Web Push reminders'),
  ('gamification', true, 'Optional non-competitive productivity milestones')
on conflict (key) do nothing;

insert into public.public_quotes (text_ar, text_en, text_fr, category, is_original) values
  ('الخطوات الصغيرة المتواصلة تصنع الفرق الأكبر مع نهاية العام.', 'Small, steady steps create the greatest change by the end of the year.', 'Les petits pas réguliers créent les plus grands changements en fin d''année.', 'consistency', true),
  ('خطط لحياتك، وليس فقط ليومك.', 'Plan your life, not just your day.', 'Planifiez votre vie, pas seulement votre journée.', 'planning', true),
  ('ليست كل أيامك متشابهة، يكفي أن تواصل بلطف نحو ما يهمك.', 'Not every day feels the same; continuing gently toward what matters is enough.', 'Tous les jours ne se ressemblent pas ; avancer avec douceur vers l''essentiel suffit.', 'wellness', true),
  ('وقتك مساحة تُرتَّب بالنية قبل الجدول.', 'Your time is a space arranged by intention before schedules.', 'Votre temps s''organise d''abord par l''intention avant l''agenda.', 'intention', true),
  ('الامتنان يحوّل التفاصيل العادية إلى ذاكرة دافئة.', 'Gratitude turns ordinary details into warm memories.', 'La gratitude transforme les détails ordinaires en souvenirs chaleureux.', 'gratitude', true),
  ('ابدأ بما تملك الآن، والوضوح يأتي أثناء الطريق.', 'Begin with what you have now; clarity arrives along the way.', 'Commencez avec ce que vous avez ; la clarté vient en chemin.', 'action', true),
  ('الراحة جزء من الخطة، لا انقطاع عنها.', 'Rest is part of the plan, not an interruption from it.', 'Le repos fait partie du plan, pas d''une interruption.', 'rest', true),
  ('مراجعة أسبوعية هادئة تغنيك عن عشرات الخطط المستعجلة.', 'A calm weekly review replaces dozens of rushed plans.', 'Une revue hebdomadaire sereine remplace des dizaines de plans précipités.', 'review', true);
