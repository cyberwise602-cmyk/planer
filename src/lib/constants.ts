import type { CurrencyCode, LifeAreaKey, ModuleKey } from "@/types/models";

export const WORD_OF_YEAR_SUGGESTIONS = [
  { key: "sakinah", ar: "سكينة", en: "Serenity", fr: "Sérénité" },
  { key: "injaz", ar: "إنجاز", en: "Achievement", fr: "Accomplissement" },
  { key: "tawazun", ar: "توازن", en: "Balance", fr: "Équilibre" },
  { key: "qurb", ar: "قرب", en: "Closeness", fr: "Proximité" },
  { key: "shajaa", ar: "شجاعة", en: "Courage", fr: "Courage" },
  { key: "numuw", ar: "نمو", en: "Growth", fr: "Croissance" },
  { key: "imtinan", ar: "امتنان", en: "Gratitude", fr: "Gratitude" },
  { key: "istimrariya", ar: "استمرارية", en: "Consistency", fr: "Régularité" },
];

export const LIFE_AREAS: {
  key: LifeAreaKey;
  ar: string;
  en: string;
  fr: string;
  color: string;
}[] = [
  { key: "faith", ar: "الإيمان والروحانيات", en: "Faith & Spirituality", fr: "Foi et spiritualité", color: "#2F665B" },
  { key: "health", ar: "الصحة الجسدية", en: "Physical Health", fr: "Santé physique", color: "#6F8B74" },
  { key: "mental_wellness", ar: "الصحة النفسية", en: "Mental Wellness", fr: "Bien-être mental", color: "#76659C" },
  { key: "family", ar: "العائلة", en: "Family", fr: "Famille", color: "#C58967" },
  { key: "relationships", ar: "العلاقات", en: "Relationships", fr: "Relations", color: "#B56F7D" },
  { key: "work", ar: "العمل", en: "Work", fr: "Travail", color: "#3E708A" },
  { key: "education", ar: "التعليم", en: "Education", fr: "Éducation", color: "#5C7BA3" },
  { key: "finance", ar: "الاستقرار المالي", en: "Financial Stability", fr: "Stabilité financière", color: "#9A7B3E" },
  { key: "personal_development", ar: "التطوير الشخصي", en: "Personal Development", fr: "Développement personnel", color: "#5E8B6F" },
  { key: "hobbies", ar: "الهوايات", en: "Hobbies", fr: "Loisirs", color: "#B87A4F" },
  { key: "travel", ar: "السفر", en: "Travel", fr: "Voyage", color: "#4D8B9B" },
  { key: "self_care", ar: "العناية بالذات", en: "Self-Care", fr: "Soin de soi", color: "#A87C95" },
];

export const CURRENCIES: { code: CurrencyCode; labelAr: string; labelEn: string }[] = [
  { code: "DZD", labelAr: "دينار جزائري (DZD)", labelEn: "Algerian Dinar (DZD)" },
  { code: "USD", labelAr: "دولار أمريكي (USD)", labelEn: "US Dollar (USD)" },
  { code: "EUR", labelAr: "يورو (EUR)", labelEn: "Euro (EUR)" },
  { code: "GBP", labelAr: "جنيه إسترليني (GBP)", labelEn: "British Pound (GBP)" },
  { code: "MAD", labelAr: "درهم مغربي (MAD)", labelEn: "Moroccan Dirham (MAD)" },
  { code: "TND", labelAr: "دينار تونسي (TND)", labelEn: "Tunisian Dinar (TND)" },
  { code: "SAR", labelAr: "ريال سعودي (SAR)", labelEn: "Saudi Riyal (SAR)" },
  { code: "AED", labelAr: "درهم إماراتي (AED)", labelEn: "UAE Dirham (AED)" },
  { code: "EGP", labelAr: "جنيه مصري (EGP)", labelEn: "Egyptian Pound (EGP)" },
];

export const MOOD_OPTIONS = [
  { key: "happy", ar: "سعيدة", en: "Happy", fr: "Heureux", color: "#E6B450" },
  { key: "calm", ar: "هادئة", en: "Calm", fr: "Calme", color: "#6F8B74" },
  { key: "neutral", ar: "عادية", en: "Neutral", fr: "Neutre", color: "#A7B2A9" },
  { key: "excited", ar: "متحمّسة", en: "Excited", fr: "Enthousiaste", color: "#D97F5D" },
  { key: "grateful", ar: "ممتنّة", en: "Grateful", fr: "Reconnaissant", color: "#D6B98C" },
  { key: "sad", ar: "حزينة", en: "Sad", fr: "Triste", color: "#6889A8" },
  { key: "anxious", ar: "قلقة", en: "Anxious", fr: "Anxieux", color: "#9C7BB8" },
  { key: "tired", ar: "متعبة", en: "Tired", fr: "Fatigué", color: "#8C8479" },
  { key: "overwhelmed", ar: "مضغوطة", en: "Overwhelmed", fr: "Débordé", color: "#B56F7D" },
] as const;

export const DEFAULT_ENABLED_MODULES: Record<ModuleKey, boolean> = {
  planner: true,
  calendar: true,
  tasks: true,
  goals: true,
  habits: true,
  spiritual: true,
  ramadan: true,
  journal: true,
  mood_garden: true,
  gratitude: true,
  health: true,
  cycle: false, // STRICTLY opt-in; never assumed
  self_care: true,
  finance: true,
  projects: true,
  focus: true,
  notes: true,
  library: true,
  learning: true,
  vision_board: true,
  achievements: true,
  dates_with_myself: true,
  future_letters: true,
  memories: true,
  challenges: true,
  templates: true,
  stickers: true,
  reviews: true,
  analytics: true,
  ai: true,
  wrapped: true,
};

export const MODULE_CATALOG: {
  key: ModuleKey;
  href: string;
  group: "core" | "spirit" | "wellness" | "finance" | "creative" | "intelligence";
  ar: string;
  en: string;
  fr: string;
  icon: string;
}[] = [
  { key: "planner", href: "/planner/daily", group: "core", ar: "المخطط اليومي", en: "Daily Planner", fr: "Agenda quotidien", icon: "sun" },
  { key: "calendar", href: "/calendar", group: "core", ar: "التقويم", en: "Calendar", fr: "Calendrier", icon: "calendar" },
  { key: "tasks", href: "/tasks", group: "core", ar: "المهام", en: "Tasks", fr: "Tâches", icon: "check-square" },
  { key: "goals", href: "/goals", group: "core", ar: "الأهداف", en: "Goals", fr: "Objectifs", icon: "target" },
  { key: "habits", href: "/habits", group: "core", ar: "العادات", en: "Habits", fr: "Habitudes", icon: "repeat" },
  { key: "projects", href: "/projects", group: "core", ar: "المشاريع", en: "Projects", fr: "Projets", icon: "folder-kanban" },
  { key: "focus", href: "/focus", group: "core", ar: "وضع التركيز", en: "Focus Mode", fr: "Mode concentration", icon: "timer" },
  { key: "spiritual", href: "/spiritual", group: "spirit", ar: "الروحانيات", en: "Spiritual Planner", fr: "Spiritualité", icon: "moon" },
  { key: "ramadan", href: "/ramadan", group: "spirit", ar: "رمضان", en: "Ramadan", fr: "Ramadan", icon: "sparkles" },
  { key: "journal", href: "/journal", group: "wellness", ar: "اليوميات", en: "Journal", fr: "Journal", icon: "book-open" },
  { key: "mood_garden", href: "/mood-garden", group: "wellness", ar: "حديقة المزاج", en: "Mood Garden", fr: "Jardin d'humeur", icon: "cat" },
  { key: "gratitude", href: "/gratitude", group: "wellness", ar: "الامتنان", en: "Gratitude", fr: "Gratitude", icon: "heart" },
  { key: "health", href: "/health", group: "wellness", ar: "الصحة واللياقة", en: "Health", fr: "Santé", icon: "activity" },
  { key: "cycle", href: "/health/cycle", group: "wellness", ar: "الدورة الشهرية", en: "Cycle Tracker", fr: "Suivi du cycle", icon: "calendar-heart" },
  { key: "self_care", href: "/health/self-care", group: "wellness", ar: "العناية الشخصية", en: "Self-Care", fr: "Soin de soi", icon: "droplets" },
  { key: "finance", href: "/finance", group: "finance", ar: "المالية", en: "Finance", fr: "Finances", icon: "wallet" },
  { key: "notes", href: "/notes", group: "finance", ar: "الملاحظات", en: "Notes", fr: "Notes", icon: "file-text" },
  { key: "library", href: "/library", group: "finance", ar: "المكتبة الرقمية", en: "Library", fr: "Bibliothèque", icon: "library" },
  { key: "learning", href: "/learning", group: "finance", ar: "التعلم والمهارات", en: "Learning", fr: "Apprentissage", icon: "graduation-cap" },
  { key: "vision_board", href: "/vision-board", group: "creative", ar: "لوحة الرؤية", en: "Vision Board", fr: "Tableau de vision", icon: "layout-grid" },
  { key: "achievements", href: "/achievements", group: "creative", ar: "جرة الإنجازات", en: "Achievement Jar", fr: "Bocal des réussites", icon: "award" },
  { key: "dates_with_myself", href: "/dates-with-myself", group: "creative", ar: "مواعيد مع نفسي", en: "Dates with Myself", fr: "Rendez-vous avec soi", icon: "coffee" },
  { key: "future_letters", href: "/future-letters", group: "creative", ar: "رسائل المستقبل", en: "Future Letters", fr: "Lettres au futur", icon: "mail" },
  { key: "memories", href: "/memories", group: "creative", ar: "الذكريات", en: "Memories", fr: "Souvenirs", icon: "image" },
  { key: "challenges", href: "/challenges", group: "creative", ar: "التحديات الشهرية", en: "Challenges", fr: "Défis", icon: "flame" },
  { key: "templates", href: "/templates", group: "creative", ar: "القوالب", en: "Templates", fr: "Modèles", icon: "copy" },
  { key: "stickers", href: "/stickers", group: "creative", ar: "الملصقات والاقتباسات", en: "Stickers & Quotes", fr: "Autocollants & citations", icon: "sticker" },
  { key: "reviews", href: "/reviews", group: "intelligence", ar: "المراجعات", en: "Reviews", fr: "Revues", icon: "clipboard-check" },
  { key: "analytics", href: "/analytics", group: "intelligence", ar: "التحليلات", en: "Analytics", fr: "Analyses", icon: "bar-chart-3" },
  { key: "ai", href: "/ai", group: "intelligence", ar: "المساعد الذكي", en: "AI Assistant", fr: "Assistant IA", icon: "wand-2" },
  { key: "wrapped", href: "/wrapped", group: "intelligence", ar: "ملخص عامي", en: "Annual Wrapped", fr: "Rétrospective", icon: "gift" },
];

export const DEFAULT_2027_CHALLENGES = [
  { month: 1, titleAr: "إعادة ضبط وبناء عادات إيجابية", titleEn: "Reset & build positive habits", action: "15 دقيقة من عادة يومية واحدة" },
  { month: 2, titleAr: "الاستعداد الروحي والحياة الواعية", titleEn: "Spiritual preparation & intentional living", action: "ورد يومي هادئ + نية صباحية" },
  { month: 3, titleAr: "الثبات الروحي والامتنان", titleEn: "Spiritual consistency & gratitude", action: "تسجيل 3 نعم يوميًا" },
  { month: 4, titleAr: "العناية بالذات والصحة", titleEn: "Self-care & wellness", action: "20 دقيقة مشي أو استرخاء" },
  { month: 5, titleAr: "القراءة والمعرفة", titleEn: "Reading & knowledge", action: "قراءة 15 صفحة يوميًا" },
  { month: 6, titleAr: "الانضباط المالي", titleEn: "Financial discipline", action: "تسجيل كل المصاريف اليومية" },
  { month: 7, titleAr: "النشاط البدني", titleEn: "Physical activity", action: "حركة لطيفة لمدة 25 دقيقة" },
  { month: 8, titleAr: "تقليل الضوضاء الرقمية", titleEn: "Digital detox", action: "ساعة قبل النوم دون شاشات" },
  { month: 9, titleAr: "تعلم مهارة جديدة", titleEn: "Learn a new skill", action: "درس أو تدريب قصير يوميًا" },
  { month: 10, titleAr: "العمل العميق والإنتاجية", titleEn: "Deep work & productivity", action: "جلسة تركيز واحدة بلا مقاطعة" },
  { month: 11, titleAr: "الترتيب والتخفيف من الفوضى", titleEn: "Decluttering & organization", action: "ترتيب زاوية صغيرة يوميًا" },
  { month: 12, titleAr: "التأمل والاحتفاء بالإنجازات", titleEn: "Reflection & celebration", action: "تدوين إنجاز واحد يوميًا" },
];

export const ORIGINAL_QUOTES = [
  { id: "q1", category: "consistency", ar: "الخطوات الصغيرة المتواصلة تصنع الفرق الأكبر مع نهاية العام.", en: "Small, steady steps create the greatest change by the end of the year.", fr: "Les petits pas réguliers créent les plus grands changements en fin d'année." },
  { id: "q2", category: "planning", ar: "خطط لحياتك، وليس فقط ليومك.", en: "Plan your life, not just your day.", fr: "Planifiez votre vie, pas seulement votre journée." },
  { id: "q3", category: "wellness", ar: "ليست كل أيامك متشابهة، يكفي أن تواصل بلطف نحو ما يهمك.", en: "Not every day feels the same; moving gently toward what matters is enough.", fr: "Tous les jours ne se ressemblent pas ; avancer avec douceur suffit." },
  { id: "q4", category: "intention", ar: "وقتك مساحة تُرتَّب بالنية قبل الجدول.", en: "Your time is a space arranged by intention before schedules.", fr: "Votre temps s'organise par l'intention avant l'agenda." },
  { id: "q5", category: "gratitude", ar: "الامتنان يحوّل التفاصيل العادية إلى ذاكرة دافئة.", en: "Gratitude turns ordinary details into warm memories.", fr: "La gratitude transforme les détails ordinaires en souvenirs chaleureux." },
  { id: "q6", category: "action", ar: "ابدأ بما تملك الآن، والوضوح يأتي أثناء الطريق.", en: "Begin with what you have now; clarity arrives along the way.", fr: "Commencez avec ce que vous avez ; la clarté vient en chemin." },
  { id: "q7", category: "rest", ar: "الراحة جزء من الخطة، لا انقطاع عنها.", en: "Rest is part of the plan, not an interruption from it.", fr: "Le repos fait partie du plan, pas d'une interruption." },
  { id: "q8", category: "review", ar: "مراجعة أسبوعية هادئة تغنيك عن عشرات الخطط المستعجلة.", en: "A calm weekly review replaces dozens of rushed plans.", fr: "Une revue hebdomadaire sereine remplace des dizaines de plans précipités." },
];

export const DEFAULT_DASHBOARD_WIDGETS = [
  { id: "greeting", visible: true, size: "full" as const, order: 0 },
  { id: "mood_gratitude", visible: true, size: "half" as const, order: 1 },
  { id: "todays_focus", visible: true, size: "full" as const, order: 2 },
  { id: "daily_overview", visible: true, size: "full" as const, order: 3 },
  { id: "smart_insights", visible: true, size: "full" as const, order: 4 },
  { id: "water_focus", visible: true, size: "half" as const, order: 5 },
  { id: "prayers", visible: true, size: "full" as const, order: 6 },
  { id: "year_progress", visible: true, size: "full" as const, order: 7 },
  { id: "daily_quote", visible: true, size: "full" as const, order: 8 },
];

export const ISLAMIC_OCCASIONS_2027 = [
  { date: "2027-02-08", note: "بداية رمضان المتوقعة (تقديرية — حسب رؤية الهلال)", key: "ramadan_start" },
  { date: "2027-03-09", note: "عيد الفطر المتوقع (تقديري)", key: "eid_fitr" },
  { date: "2027-05-16", note: "يوم عرفة المتوقع (تقديري)", key: "arafah" },
  { date: "2027-05-17", note: "عيد الأضحى المتوقع (تقديري)", key: "eid_adha" },
  { date: "2027-06-06", note: "رأس السنة الهجرية 1449 المتوقع (تقديري)", key: "hijri_new_year" },
];
