export type Locale = "ar" | "en" | "fr";
export type Direction = "rtl" | "ltr";
export type ColorMode = "light" | "dark" | "system" | "sunset";
export type CardStyle = "soft" | "bordered" | "flat" | "elevated";
export type ThemeId =
  | "botanical"
  | "soft-pink"
  | "luxury-cream-gold"
  | "lavender"
  | "minimal-mono"
  | "islamic-geometric"
  | "midnight-dark"
  | "ocean-blue"
  | "warm-terracotta"
  | "custom";

export type FontChoice = "ibm-plex-sans-arabic" | "tajawal" | "cairo" | "noto-sans-arabic";

export type CurrencyCode = "DZD" | "USD" | "EUR" | "GBP" | "MAD" | "TND" | "SAR" | "AED" | "EGP";

export type ModuleKey =
  | "planner"
  | "calendar"
  | "tasks"
  | "goals"
  | "habits"
  | "spiritual"
  | "ramadan"
  | "journal"
  | "mood_garden"
  | "gratitude"
  | "health"
  | "cycle"
  | "self_care"
  | "finance"
  | "projects"
  | "focus"
  | "notes"
  | "library"
  | "learning"
  | "vision_board"
  | "achievements"
  | "dates_with_myself"
  | "future_letters"
  | "memories"
  | "challenges"
  | "templates"
  | "stickers"
  | "reviews"
  | "analytics"
  | "ai"
  | "wrapped";

export type LifeAreaKey =
  | "faith"
  | "health"
  | "mental_wellness"
  | "family"
  | "relationships"
  | "work"
  | "education"
  | "finance"
  | "personal_development"
  | "hobbies"
  | "travel"
  | "self_care";

export interface CustomThemeConfig {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  mutedText: string;
}

export interface DashboardWidgetConfig {
  id: string;
  visible: boolean;
  size: "full" | "half";
  order: number;
}

export interface PrayerSettings {
  method:
    | "MuslimWorldLeague"
    | "Egyptian"
    | "UmmAlQura"
    | "Karachi"
    | "NorthAmerica"
    | "Dubai"
    | "Qatar"
    | "Kuwait"
    | "Morocco"
    | "Tunisia";
  madhab: "Shafi" | "Hanafi";
  adjustments: {
    fajr: number;
    dhuhr: number;
    asr: number;
    maghrib: number;
    isha: number;
  };
}

export interface NotificationSettings {
  enabled: boolean;
  quietEnabled?: boolean;
  adhanEnabledAt?: string;
  waterEnabledAt?: string;
  waterSnooze?: { from: string; until: string };
  snoozeMinutes?: number;
  taskLeadMinutes?: number;
  eventLeadMinutes?: number;
  hidePreview?: boolean;
  catchUp?: boolean;
  quietStart: string;
  quietEnd: string;
  categories: {
    tasks: boolean;
    calendar: boolean;
    habits: boolean;
    prayers: boolean;
    water: boolean;
    reviews: boolean;
    bills: boolean;
    letters: boolean;
    deadlines: boolean;
  };
}

export interface SearchPrivacySettings {
  journal: boolean;
  health: boolean;
  cycle: boolean;
  spiritual: boolean;
  finance: boolean;
}

export interface AIConsentSettings {
  core: boolean;
  journal: boolean;
  health: boolean;
  finance: boolean;
  spiritual: boolean;
  cycle: boolean;
}

export interface BaseEntity {
  id: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  role: "user" | "support_admin" | "content_admin" | "super_admin";
  country: string;
  city: string;
  timezone: string;
  latitude: number;
  longitude: number;
  preferredLanguage: Locale;
  preferredCurrency: CurrencyCode;
  firstDayOfWeek: number; // 6 = Saturday, 0 = Sunday, 1 = Monday
  dateFormat: string;
  showHijri: boolean;
  hijriOffsetDays: number;
  activeYear: number;
  wordOfTheYear: string;
  firstVisitPending?: boolean;
  onboardingCompleted: boolean;
  onboardingStep: number;
  isGuest: boolean;
  demoModeEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  localBackup?:boolean;
  widgetEnabled?:boolean;
  backgroundReminders?:boolean;
  themeId: ThemeId;
  colorMode: ColorMode;
  ramadanThemeEnabled: boolean;
  customTheme: CustomThemeConfig;
  fontFamily: FontChoice;
  cardStyle: CardStyle;
  plannerCover: string;
  dailyLayout: "structured" | "minimal";
  dashboardLayout: DashboardWidgetConfig[];
  navShortcuts: string[];
  gamificationEnabled: boolean;
  reducedMotion: boolean;
  enabledModules: Record<ModuleKey, boolean>;
  searchIncludeSensitive: SearchPrivacySettings;
  aiConsent: AIConsentSettings;
  notificationSettings: NotificationSettings;
  prayerSettings: PrayerSettings;
  ramadanStartDate: string; // provisional default '2027-02-08'
  ramadanDurationDays: 29 | 30;
  waterTargetMl: number;
  waterServingMl: number;
  privacyLockHash?: string;
  privacyLockSalt?: string;
  privacyLockModules: string[];
  planSlug: "free" | "premium";
  updatedAt: string;
}

export interface PlannerYear extends BaseEntity {
  year: number;
  wordOfYear: string;
  visionStatement: string;
  selectedAreas: LifeAreaKey[];
  whoAmIToday: {
    feeling: string;
    proudOf: string;
    difficult: string;
    wantToChange: string;
    mattersMost: string;
  };
  whoIWantToBecome: string;
  intentions: string[];
  values: string[];
  leavingBehind: string[];
  welcoming: string[];
  bucketList: { id: string; text: string; done: boolean }[];
  wishes27: { id: string; text: string; done: boolean }[];
  annualBudget: number;
  budgetCurrency: CurrencyCode;
  readingGoalBooks: number;
  spiritualGoals: { id: string; text: string; done: boolean }[];
  annualReflection: string;
}

export interface LifeAssessment extends BaseEntity {
  year: number;
  periodLabel: string;
  assessedOn: string;
  scores: Partial<Record<LifeAreaKey, number>>;
  notes: string;
}

export type GoalMeasurementType =
  | "percentage"
  | "number"
  | "currency"
  | "duration"
  | "milestones"
  | "binary"
  | "custom";

export type GoalStatus = "draft" | "active" | "paused" | "completed" | "archived" | "abandoned";

export interface GoalMilestone {
  id: string;
  title: string;
  dueDate?: string;
  completed: boolean;
  completedAt?: string;
}

export interface Goal extends BaseEntity {
  year: number;
  quarter?: 1 | 2 | 3 | 4;
  parentGoalId?: string;
  periodTargets?: Record<string,string>;
  category: LifeAreaKey | string;
  title: string;
  description: string;
  motivation: string;
  whyItMatters: string;
  firstStep: string;
  startDate?: string;
  deadline?: string;
  priority: "low" | "medium" | "high" | "critical";
  status: GoalStatus;
  measurementType: GoalMeasurementType;
  currentValue: number;
  targetValue: number;
  unit?: string;
  currency?: CurrencyCode;
  autoProgress: boolean;
  expectedObstacles: string;
  requiredResources: string;
  successCriteria: string;
  personalReward: string;
  coverColor?: string;
  reflectionNotes: string;
  milestones: GoalMilestone[];
}

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export type TaskStatus = "inbox" | "todo" | "in_progress" | "completed" | "archived";

export interface Task extends BaseEntity {
  goalId?: string;
  milestoneId?: string;
  projectId?: string;
  title: string;
  description: string;
  startDate?: string;
  dueDate?: string;
  dueTime?: string;
  priority: "low" | "medium" | "high" | "urgent";
  eisenhowerQuadrant?: "do_first" | "schedule" | "delegate" | "eliminate";
  status: TaskStatus;
  isTopThree: boolean;
  estimatedMinutes?: number;
  actualMinutes?: number;
  category: string;
  tags: string[];
  subtasks: TaskSubtask[];
  notes: string;
  recurrence?: {
    frequency: "daily" | "weekly" | "monthly" | "weekdays" | "none";
    daysOfWeek?: number[];
    endDate?: string;
  };
  reminderAt?: string;
  completedAt?: string;
  deletedAt?: string;
}

export interface Project extends BaseEntity {
  goalId?: string;
  name: string;
  description: string;
  color: string;
  status: "planning" | "active" | "paused" | "completed" | "archived";
  priority: "low" | "medium" | "high";
  startDate?: string;
  deadline?: string;
  budget?: number;
  currency: CurrencyCode;
  notes: string;
  milestones: { id: string; title: string; dueDate?: string; done: boolean }[];
  templateKey?: string;
}

export interface CalendarEvent extends BaseEntity {
  title: string;
  description: string;
  category: string;
  color: string;
  startAt: string; // ISO
  endAt: string; // ISO
  allDay: boolean;
  timezone: string;
  location?: string;
  rrule?: string;
  reminderMinutes?: number;
  prayerAnchor?: "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";
  prayerOffsetMinutes?: number;
  isBirthday: boolean;
  externalUid?: string;
  notes: string;
}

export interface PeriodPlan extends BaseEntity {
  planType: "quarterly" | "monthly" | "weekly" | "daily";
  periodKey: string; // e.g., "2027-Q1", "2027-01", "2027-W01", "2027-01-01"
  layoutMode?: "structured" | "minimal";
  priorities: string[];
  intentions: string[];
  timeBlocks: { id: string; start: string; end: string; title: string; prayerAnchor?: string; color?: string }[];
  mealNotes: string;
  exerciseNotes: string;
  spiritualGoals: string[];
  personalAppointment: string;
  budget: number;
  currency: CurrencyCode;
  reflection: string;
  dailyNote: string;
}

export interface Habit extends BaseEntity {
  goalId?: string;
  title: string;
  description: string;
  category: string;
  habitKind: "positive" | "reduction" | "quantitative";
  frequency: "daily" | "weekly" | "monthly" | "weekdays" | "custom";
  targetDays: number[]; // 0..6
  targetCount: number;
  unit?: string;
  difficulty: "easy" | "medium" | "hard";
  stackAfter?: string;
  reminderTime?: string;
  restDays: number[];
  color: string;
  icon: string;
  isArchived: boolean;
}

export interface HabitEntry extends BaseEntity {
  habitId: string;
  entryDate: string; // YYYY-MM-DD
  status: "completed" | "skipped" | "rest" | "missed" | "partial";
  value: number;
  note?: string;
}

export type PrayerKey =
  | "fajr"
  | "dhuhr"
  | "asr"
  | "maghrib"
  | "isha"
  | "sunnah_fajr"
  | "sunnah_dhuhr"
  | "sunnah_maghrib"
  | "sunnah_isha"
  | "witr"
  | "duha"
  | "qiyam"
  | "taraweeh";

export type PrayerStatus = "completed" | "not_recorded" | "excused" | "not_applicable";

export interface PrayerEntry extends BaseEntity {
  entryDate: string;
  prayerKey: PrayerKey;
  status: PrayerStatus;
  note?: string;
}

export interface QuranPlan extends BaseEntity {
  title: string;
  planType: "khatmah" | "memorization" | "revision" | "ramadan";
  startDate: string;
  targetEndDate?: string;
  dailyPagesTarget: number;
  completedJuz: number[]; // 1..30
  pagesReadTotal: number;
  isActive: boolean;
}

export interface QuranReflection extends BaseEntity {
  planId?: string;
  entryDate: string;
  surahNumber?: number;
  juzNumber?: number;
  pagesRead: number;
  verseText: string;
  verseRef: string;
  reflection: string;
  lesson: string;
  actionStep: string;
}

export interface MemorizationEntry extends BaseEntity {
  surahNumber: number;
  status: "planned" | "in_progress" | "memorized" | "revising";
  fromAyah?: number;
  toAyah?: number;
  nextRevisionDate?: string;
  notes: string;
}

export type AdhkarCategory = "morning" | "evening" | "after_prayer" | "sleep" | "daily" | "custom";

export interface AdhkarProgress extends BaseEntity {
  entryDate: string;
  category: AdhkarCategory;
  dhikrKey: string;
  completedCount: number;
  targetCount: number;
}

export interface DuaEntry extends BaseEntity {
  content: string;
  category: string;
  entryDate: string;
  notes: string;
  reflection: string;
  status: "active" | "answered" | "archived";
  answeredDate?: string;
}

export interface FastingEntry extends BaseEntity {
  entryDate: string;
  fastType: "ramadan" | "voluntary" | "makeup";
  status: "fasted" | "excused" | "not_recorded" | "intended";
  note?: string;
}

export interface CharityEntry extends BaseEntity {
  entryDate: string;
  amount?: number;
  currency: CurrencyCode;
  kind: "sadaqah" | "zakat" | "fitr" | "non_monetary";
  description: string;
  isRamadan: boolean;
}

export interface RamadanPlan extends BaseEntity {
  year: number;
  startDate: string;
  durationDays: 29 | 30;
  intentions: string[];
  iftarMeals: { id: string; day: number; meal: string }[];
  suhoorMeals: { id: string; day: number; meal: string }[];
  groceryList: { id: string; item: string; done: boolean }[];
  budget: number;
  currency: CurrencyCode;
  familyActivities: { id: string; text: string; done: boolean }[];
  lastTenNights: { id: string; night: number; intention: string; done: boolean }[];
  eidPrep: { id: string; text: string; done: boolean }[];
  memories: { id: string; day: number; text: string }[];
  postReflection: string;
}

export type JournalTemplateType =
  | "free"
  | "brain_dump"
  | "circle_of_control"
  | "emotional"
  | "morning"
  | "evening"
  | "unsent_letter"
  | "boundaries"
  | "self_compassion"
  | "difficult_day"
  | "rest_day"
  | "lessons"
  | "positive_memory"
  | "weekly_reflection";

export type JournalPaper = "plain" | "ruled" | "dotted";

export interface JournalEntry extends BaseEntity {
  paper?: JournalPaper;
  sticker?: string;
  entryDate: string;
  templateType: JournalTemplateType;
  title: string;
  content: string;
  structuredData?: {
    canControl?: string[];
    cannotControl?: string[];
    thoughts?: { id: string; text: string; convertedTo?: string }[];
  };
  emotion?: string;
  emotionIntensity?: number;
  triggers?: string;
  whatHelped?: string;
  whatINeed?: string;
  isPrivate: boolean;
  tags: string[];
}

export interface GratitudeEntry extends BaseEntity {
  entryDate: string;
  period: "daily" | "weekly";
  items: string[];
  goodThing: string;
  selfAppreciation: string;
  bestMoment: string;
}

export interface MoodEntry extends BaseEntity {
  entryDate: string; // YYYY-MM-DD
  moodKey: string;
  moodLabel: string;
  color: string;
  intensity?: number;
  note?: string;
}

export interface WaterEntry extends BaseEntity {
  entryDate: string;
  amountMl: number;
  dailyTargetMl: number;
}

export interface SleepEntry extends BaseEntity {
  entryDate: string;
  bedtime: string; // HH:mm
  wakeTime: string; // HH:mm
  durationMinutes: number;
  quality: number; // 1..5
  notes: string;
}

export interface ExerciseEntry extends BaseEntity {
  entryDate: string;
  activityType: string;
  title: string;
  durationMinutes: number;
  isRestDay: boolean;
  isOutdoor: boolean;
  notes: string;
}

export interface MealPlanEntry extends BaseEntity {
  planDate: string;
  mealType: "breakfast" | "lunch" | "dinner" | "snack" | "iftar" | "suhoor";
  title: string;
  ingredients: string[];
  recipeNotes: string;
  isSavedRecipe: boolean;
}

export interface CycleEntry extends BaseEntity {
  startDate: string;
  endDate?: string;
  symptoms: string[];
  flowLevel?: "light" | "medium" | "heavy" | "spotting";
  notes: string;
}

export interface CareRoutine extends BaseEntity {
  routineType: "skincare_am" | "skincare_pm" | "hair_care" | "weekly_self_care" | "hygiene" | "product" | "appointment";
  title: string;
  steps: { id: string; text: string }[];
  schedule: string;
  reminderDate?: string;
  notes: string;
  completedDates: string[];
}

export interface Transaction extends BaseEntity {
  kind: "income" | "expense" | "transfer";
  amount: number; // stored cleanly, computed via integer minor units
  currency: CurrencyCode;
  category: string;
  description: string;
  txDate: string;
  paymentMethod: string;
  isRecurring: boolean;
  recurrenceInterval?: string;
  notes: string;
}

export interface Budget extends BaseEntity {
  year: number;
  month: number;
  category: string; // '__total__' or category name
  currency: CurrencyCode;
  plannedAmount: number;
  alertThresholdPct: number;
}

export interface SavingsGoal extends BaseEntity {
  name: string;
  targetAmount: number;
  savedAmount: number;
  currency: CurrencyCode;
  deadline?: string;
  challengeType?: "30_day" | "52_week" | "no_spend" | "emergency_fund" | "custom";
  color: string;
  notes: string;
  contributions: { id: string; amount: number; date: string; note?: string }[];
}

export interface FinanceSubscription extends BaseEntity {
  name: string;
  amount: number;
  currency: CurrencyCode;
  billingCycle: "weekly" | "monthly" | "quarterly" | "yearly";
  nextDueDate: string;
  category: string;
  isActive: boolean;
  notes: string;
}

export interface Debt extends BaseEntity {
  name: string;
  direction: "i_owe" | "owed_to_me";
  totalAmount: number;
  paidAmount: number;
  currency: CurrencyCode;
  dueDate?: string;
  notes: string;
}

export interface WishlistItem extends BaseEntity {
  title: string;
  estimatedCost: number;
  currency: CurrencyCode;
  priority: "low" | "medium" | "high";
  purchased: boolean;
  url?: string;
  notes: string;
}

export interface Note extends BaseEntity {
  goalId?: string;
  projectId?: string;
  title: string;
  content: string;
  folder: string;
  templateType: string;
  tags: string[];
  links: string[];
  isFavorite: boolean;
  isArchived: boolean;
}

export interface Book extends BaseEntity {
  title: string;
  author: string;
  category: string;
  coverColor: string;
  coverArt?: string;
  coverImage?: string;
  totalPages: number;
  pagesRead: number;
  status: "want_to_read" | "reading" | "completed" | "paused";
  startDate?: string;
  completionDate?: string;
  rating?: number;
  notes: string;
  quotes: { id: string; text: string; page?: number }[];
}

export interface Course extends BaseEntity {
  name: string;
  provider: string;
  totalLessons: number;
  completedLessons: number;
  status: "planned" | "active" | "completed" | "paused";
  completionDate?: string;
  notes: string;
}

export interface Skill extends BaseEntity {
  name: string;
  category: string;
  level: number; // 1..10
  milestones: { id: string; title: string; done: boolean }[];
  resources: { id: string; title: string; url?: string }[];
  notes: string;
}

export interface FocusSession extends BaseEntity {
  taskId?: string;
  mode: "pomodoro" | "custom" | "deep_work" | "short_break" | "long_break";
  plannedMinutes: number;
  actualMinutes: number;
  startedAt: string;
  endedAt?: string;
  completed: boolean;
  notes: string;
}

export interface VisionBoardItem {
  id: string;
  itemType: "text" | "quote" | "goal" | "sticker" | "image" | "color";
  category: string;
  content: string;
  color: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  rotation: number;
}

export interface VisionBoard extends BaseEntity {
  title: string;
  year: number;
  layoutMode: "grid" | "freeform";
  background: string;
  items: VisionBoardItem[];
}

export interface Achievement extends BaseEntity {
  title: string;
  achievedOn: string;
  category: string;
  reflection: string;
  noteColor: string;
  photoDataUrl?: string;
}

export interface FutureLetter extends BaseEntity {
  title: string;
  content: string;
  letterKind: "end_of_year" | "birthday" | "milestone" | "custom";
  unlockDate: string;
  unlockedEarlyAt?: string;
  photoDataUrl?: string;
}

export interface Memory extends BaseEntity {
  title: string;
  memoryDate: string;
  description: string;
  location: string;
  mood: string;
  tags: string[];
  photos: string[];
  stickers: string[];
  background: string;
  isFavorite: boolean;
}

export interface SelfCareDate extends BaseEntity {
  date: string;
  activity: string;
  budget: number;
  currency: CurrencyCode;
  notes: string;
  reflection: string;
  photoDataUrl?: string;
  completed: boolean;
}

export interface Challenge extends BaseEntity {
  year: number;
  month?: number;
  title: string;
  description: string;
  durationDays: number;
  dailyAction: string;
  startDate: string;
  reflection: string;
  isCustom: boolean;
  entries: Record<string, "completed" | "rest" | "skipped">;
}

export interface Review extends BaseEntity {
  reviewType: "daily" | "weekly" | "monthly" | "quarterly" | "mid_year" | "annual";
  periodKey: string;
  answers: Record<string, string>;
  aiSummary?: string;
}

export interface AppNotification extends BaseEntity {
  reminderId?: string;
  missed?: boolean;
  category: string;
  title: string;
  body: string;
  scheduledFor?: string;
  readAt?: string;
  linkPath?: string;
}

export type ReminderKind =
  | "water"
  | "prayer"
  | "adhkar"
  | "medicine"
  | "reading"
  | "stretch"
  | "sleep"
  | "custom";

export type ReminderScheduleType = "once" | "interval" | "fixed_times" | "prayer";

export interface SmartReminder extends BaseEntity {
  kind: ReminderKind;
  title: string;
  message: string;
  enabled: boolean;
  scheduleType: ReminderScheduleType;
  onceDate?: string; // date in the profile time zone
  /** Used when scheduleType === "interval" */
  intervalMinutes?: number;
  activeStart?: string; // HH:mm
  activeEnd?: string; // HH:mm
  /** Used when scheduleType === "fixed_times" */
  times?: string[]; // ["08:00", "20:00"]
  /** Used when scheduleType === "prayer" */
  prayers?: ("fajr" | "dhuhr" | "asr" | "maghrib" | "isha")[];
  prayerOffsetMinutes?: number; // e.g. -10 = 10 min before adhan, 0 = at adhan
  daysOfWeek: number[]; // 0..6 (Sun..Sat)
  soundEnabled: boolean;
  accentColor: string;
  linkPath?: string;
  lastTriggeredKey?: string;
  snoozedUntil?: string;
}

export interface MoneyEnvelope extends BaseEntity {
  name: string;
  monthKey: string; // YYYY-MM
  allocatedAmount: number;
  spentAmount: number;
  currency: CurrencyCode;
  color: string;
  notes: string;
  entries: { id: string; kind: "spend" | "topup"; amount: number; date: string; note?: string }[];
}

export type DocumentCategory =
  | "passport"
  | "national_id"
  | "driver_license"
  | "car_insurance"
  | "car_inspection"
  | "health_card"
  | "contract"
  | "custom";

export interface DocumentReminder extends BaseEntity {
  title: string;
  category: DocumentCategory;
  expiryDate: string; // YYYY-MM-DD
  remindDaysBefore: number;
  referenceNumber?: string;
  notes: string;
}

export type ShoppingSection = "produce" | "pantry" | "dairy_meat" | "household" | "ramadan" | "other";

export interface ShoppingItem extends BaseEntity {
  title: string;
  section: ShoppingSection;
  quantity?: string;
  checked: boolean;
}

export interface TasbihEntry extends BaseEntity {
  entryDate: string;
  phrase: string;
  count: number;
  target: number;
}

export interface DailyRitualLog extends BaseEntity {
  entryDate: string;
  morningDone: boolean;
  eveningDone: boolean;
  morningIntention: string;
  eveningWin: string;
  rolledOverCount: number;
}

export interface CountdownEvent extends BaseEntity {
  title: string;
  targetDate: string; // YYYY-MM-DD
  category: "personal" | "exam" | "travel" | "islamic" | "project" | "celebration";
  color: string;
  notes: string;
  pinnedToHome: boolean;
}

export interface UserQuote extends BaseEntity {
  text: string;
  category: string;
  isFavorite: boolean;
}

export interface UserTemplate extends BaseEntity {
  category: string;
  title: string;
  description: string;
  payload: Record<string, unknown>;
}

export interface SupportTicket extends BaseEntity {
  email?: string;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved" | "closed";
}

export interface AuditEntry {
  id: string;
  eventType: string;
  resourceType: string;
  resourceId?: string;
  timestamp: string;
  summary: string;
}

export interface SyncQueueItem {
  id: string;
  collection: string;
  entityId: string;
  operation: "upsert" | "delete";
  payload?: unknown;
  updatedAt: string;
  retries: number;
  lastError?: string;
}

export type CollectionName =
  | "folioPages" | "lifeRecords"
  | "plannerYears"
  | "lifeAssessments"
  | "goals"
  | "tasks"
  | "projects"
  | "calendarEvents"
  | "periodPlans"
  | "habits"
  | "habitEntries"
  | "prayerEntries"
  | "quranPlans"
  | "quranReflections"
  | "memorizationEntries"
  | "adhkarProgress"
  | "duaEntries"
  | "fastingEntries"
  | "charityEntries"
  | "ramadanPlans"
  | "journalEntries"
  | "gratitudeEntries"
  | "moodEntries"
  | "waterEntries"
  | "sleepEntries"
  | "exerciseEntries"
  | "mealPlans"
  | "cycleEntries"
  | "careRoutines"
  | "transactions"
  | "budgets"
  | "savingsGoals"
  | "financeSubscriptions"
  | "debts"
  | "wishlists"
  | "notes"
  | "books"
  | "courses"
  | "skills"
  | "focusSessions"
  | "visionBoards"
  | "achievements"
  | "futureLetters"
  | "memories"
  | "selfCareDates"
  | "challenges"
  | "reviews"
  | "notifications"
  | "reminders"
  | "envelopes"
  | "documents"
  | "shoppingItems"
  | "tasbihEntries"
  | "ritualLogs"
  | "countdowns"
  | "userQuotes"
  | "userTemplates"
  | "supportTickets";

export interface Scrap {
  id:string;
  kind:"sticker"|"note"|"photo"|"tape"|"ink";
  value:string;
  x:number; y:number; angle:number; size:number;
  points?:string;
}
export interface FolioPage extends BaseEntity {
  paper?:"lined"|"dots"|"grid"|"plain";
  scraps?:Scrap[];
  tint?:string;
  scene?:string;
  name?:string;
  photo?:string;
  reflections?:Record<string,string>;
  bingo?:{title:string;done:boolean}[];
  moments?:Record<string,string>;
  pins?:string[];
}
export interface LifeRecord extends BaseEntity {
  section:string;
  title:string;
  date:string;
  values:Record<string,string>;
  done:boolean;
  photo?:string;
}
