"use client";
import { mergeSnapshot } from "@/lib/domain/snapshot";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  Achievement, FolioPage, LifeRecord,
  AdhkarProgress,
  AppNotification,
  AuditEntry,
  Book,
  Budget,
  CalendarEvent,
  CareRoutine,
  Challenge,
  CharityEntry,
  CollectionName,
  CountdownEvent,
  Course,
  CycleEntry,
  DailyRitualLog,
  Debt,
  DocumentReminder,
  DuaEntry,
  ExerciseEntry,
  FastingEntry,
  FinanceSubscription,
  FocusSession,
  FutureLetter,
  Goal,
  GratitudeEntry,
  Habit,
  HabitEntry,
  JournalEntry,
  LifeAssessment,
  MealPlanEntry,
  MemorizationEntry,
  Memory,
  MoneyEnvelope,
  MoodEntry,
  Note,
  PeriodPlan,
  PlannerYear,
  PrayerEntry,
  Project,
  QuranPlan,
  QuranReflection,
  RamadanPlan,
  Review,
  SavingsGoal,
  SelfCareDate,
  ShoppingItem,
  Skill,
  SleepEntry,
  SmartReminder,
  SupportTicket,
  TasbihEntry,
  Task,
  Transaction,
  UserPreferences,
  UserProfile,
  UserQuote,
  UserTemplate,
  VisionBoard,
  WaterEntry,
  WishlistItem,
} from "@/types/models";
import {
  DEFAULT_DASHBOARD_WIDGETS,
  DEFAULT_ENABLED_MODULES,
} from "@/lib/constants";
import { THEMES, FONT_OPTIONS, resolvePalette, isDarkPalette } from "@/lib/themes";
import {
  idbClearAll,
  idbEnqueueSync,
  idbGet,
  idbGetAuditLog,
  idbGetSyncQueue,
  idbLogAudit,
  idbRemoveSyncItem,
  idbSet,
  saveWelcome,
  setActiveStorageNamespace,
} from "@/lib/db/indexeddb";
import {
  ACTIVE_USER_CHANGE_EVENT,
  clearCachedActiveUser,
  getCachedActiveUser,
  type ActiveAccessUser,
} from "@/lib/access/client";
import { cloudRequest } from "@/lib/db/cloud";
import { MESSAGES, getDirection, type Dictionary } from "@/i18n/messages";
import { uid } from "@/lib/utils";
import { calculateGoalProgress } from "@/lib/domain/goals";
import { toISODate } from "@/lib/domain/dates";
import { getLocalHHMM, timeToMinutes } from "@/lib/domain/reminders";

export interface CollectionMap {
  folioPages: FolioPage[];
  lifeRecords: LifeRecord[];
  plannerYears: PlannerYear[];
  lifeAssessments: LifeAssessment[];
  goals: Goal[];
  tasks: Task[];
  projects: Project[];
  calendarEvents: CalendarEvent[];
  periodPlans: PeriodPlan[];
  habits: Habit[];
  habitEntries: HabitEntry[];
  prayerEntries: PrayerEntry[];
  quranPlans: QuranPlan[];
  quranReflections: QuranReflection[];
  memorizationEntries: MemorizationEntry[];
  adhkarProgress: AdhkarProgress[];
  duaEntries: DuaEntry[];
  fastingEntries: FastingEntry[];
  charityEntries: CharityEntry[];
  ramadanPlans: RamadanPlan[];
  journalEntries: JournalEntry[];
  gratitudeEntries: GratitudeEntry[];
  moodEntries: MoodEntry[];
  waterEntries: WaterEntry[];
  sleepEntries: SleepEntry[];
  exerciseEntries: ExerciseEntry[];
  mealPlans: MealPlanEntry[];
  cycleEntries: CycleEntry[];
  careRoutines: CareRoutine[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  financeSubscriptions: FinanceSubscription[];
  debts: Debt[];
  wishlists: WishlistItem[];
  notes: Note[];
  books: Book[];
  courses: Course[];
  skills: Skill[];
  focusSessions: FocusSession[];
  visionBoards: VisionBoard[];
  achievements: Achievement[];
  futureLetters: FutureLetter[];
  memories: Memory[];
  selfCareDates: SelfCareDate[];
  challenges: Challenge[];
  reviews: Review[];
  notifications: AppNotification[];
  reminders: SmartReminder[];
  envelopes: MoneyEnvelope[];
  documents: DocumentReminder[];
  shoppingItems: ShoppingItem[];
  tasbihEntries: TasbihEntry[];
  ritualLogs: DailyRitualLog[];
  countdowns: CountdownEvent[];
  userQuotes: UserQuote[];
  userTemplates: UserTemplate[];
  supportTickets: SupportTicket[];
}

const EMPTY_COLLECTIONS: CollectionMap = {
  folioPages: [],
  lifeRecords: [],
  plannerYears: [],
  lifeAssessments: [],
  goals: [],
  tasks: [],
  projects: [],
  calendarEvents: [],
  periodPlans: [],
  habits: [],
  habitEntries: [],
  prayerEntries: [],
  quranPlans: [],
  quranReflections: [],
  memorizationEntries: [],
  adhkarProgress: [],
  duaEntries: [],
  fastingEntries: [],
  charityEntries: [],
  ramadanPlans: [],
  journalEntries: [],
  gratitudeEntries: [],
  moodEntries: [],
  waterEntries: [],
  sleepEntries: [],
  exerciseEntries: [],
  mealPlans: [],
  cycleEntries: [],
  careRoutines: [],
  transactions: [],
  budgets: [],
  savingsGoals: [],
  financeSubscriptions: [],
  debts: [],
  wishlists: [],
  notes: [],
  books: [],
  courses: [],
  skills: [],
  focusSessions: [],
  visionBoards: [],
  achievements: [],
  futureLetters: [],
  memories: [],
  selfCareDates: [],
  challenges: [],
  reviews: [],
  notifications: [],
  reminders: [],
  envelopes: [],
  documents: [],
  shoppingItems: [],
  tasbihEntries: [],
  ritualLogs: [],
  countdowns: [],
  userQuotes: [],
  userTemplates: [],
  supportTickets: [],
};

function createDefaultProfile(): UserProfile {
  const now = new Date().toISOString();
  return {
    id: `guest-${uid()}`,
    email: "",
    fullName: "",
    role: "user",
    country: "DZ",
    city: "Algiers",
    timezone: "Africa/Algiers",
    latitude: 36.7538,
    longitude: 3.0588,
    preferredLanguage: "ar",
    preferredCurrency: "DZD",
    firstDayOfWeek: 6,
    dateFormat: "DD/MM/YYYY",
    showHijri: true,
    hijriOffsetDays: 0,
    activeYear: 2027,
    wordOfTheYear: "",
    onboardingCompleted: false,
    onboardingStep: 1,
    isGuest: true,
    demoModeEnabled: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultPreferences(): UserPreferences {
  const defaults = THEMES["soft-pink"].light;
  return {
    themeId: "soft-pink",
    colorMode: "light",
    ramadanThemeEnabled: false,
    customTheme: {
      primary: defaults.primary,
      secondary: defaults.secondary,
      accent: defaults.accent,
      background: defaults.bg,
      surface: defaults.surface,
      text: defaults.text,
      mutedText: defaults.muted,
    },
    fontFamily: "cairo",
    cardStyle: "soft",
    plannerCover: "botanical-leaf",
    dailyLayout: "structured",
    dashboardLayout: DEFAULT_DASHBOARD_WIDGETS,
    navShortcuts: ["dashboard", "calendar", "quick_add", "goals", "more"],
    gamificationEnabled: true,
    reducedMotion: false,
    enabledModules: { ...DEFAULT_ENABLED_MODULES },
    searchIncludeSensitive: {
      journal: false,
      health: false,
      cycle: false,
      spiritual: false,
      finance: false,
    },
    aiConsent: {
      core: false,
      journal: false,
      health: false,
      finance: false,
      spiritual: false,
      cycle: false,
    },
    notificationSettings: {
      enabled: false,
      quietStart: "22:00",
      quietEnd: "07:00",
      categories: {
        tasks: true,
        calendar: true,
        habits: true,
        prayers: false,
        water: false,
        reviews: true,
        bills: true,
        letters: true,
        deadlines: true,
      },
    },
    prayerSettings: {
      method: "MuslimWorldLeague",
      madhab: "Shafi",
      adjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    },
    ramadanStartDate: "2027-02-08",
    ramadanDurationDays: 30,
    waterTargetMl: 2000,
    waterServingMl: 250,
    privacyLockModules: ["journal", "cycle", "dua"],
    planSlug: "premium",
    updatedAt: new Date().toISOString(),
  };
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: "success" | "info" | "warning" | "error";
  undoAction?: () => void;
}

interface AppContextValue {
  hydrated: boolean;
  isOnline: boolean;
  syncPendingCount: number;
  cloudAvailable: boolean;
  profile: UserProfile;
  preferences: UserPreferences;
  data: CollectionMap;
  dict: Dictionary;
  dir: "rtl" | "ltr";
  quickAddOpen: boolean;
  setQuickAddOpen: (open: boolean) => void;
  quickAddInitialType: string | null;
  openQuickAdd: (type?: string) => void;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage["tone"], undoAction?: () => void) => void;
  dismissToast: (id: string) => void;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  finishWelcome: (name: string, themeId: UserPreferences["themeId"]) => Promise<void>;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  upsertItem: <K extends CollectionName>(collection: K, item: CollectionMap[K][number]) => Promise<void>;
  removeItem: <K extends CollectionName>(collection: K, id: string, allowUndo?: boolean) => Promise<void>;
  replaceCollection: <K extends CollectionName>(collection: K, items: CollectionMap[K]) => Promise<void>;
  loadDemoData: () => Promise<void>;
  clearDemoOrAllData: () => Promise<void>;
  exportAllDataJSON: (includeSensitive?: {
    journal: boolean;
    health: boolean;
    cycle: boolean;
    spiritual: boolean;
    finance: boolean;
  }) => string;
  importDataJSON: (json: string) => Promise<{ ok: boolean; error?: string }>;
  syncNow: () => Promise<void>;
  privacyUnlocked: boolean;
  unlockPrivacy: () => void;
  lockPrivacy: () => void;
  auditLog: AuditEntry[];
  logAudit: (eventType: string, resourceType: string, summary: string, resourceId?: string) => Promise<void>;
  signOutLocal: () => Promise<void>;
  activeAccessUser: ActiveAccessUser | null;
  switchAccessCode: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loadedUser, setLoadedUser] = useState<string | null>();
  const [isOnline, setIsOnline] = useState(true);
  const [syncPendingCount, setSyncPendingCount] = useState(0);
  const [profile, setProfile] = useState<UserProfile>(() => createDefaultProfile());
  const [preferences, setPreferences] = useState<UserPreferences>(() => createDefaultPreferences());
  const [data, setData] = useState<CollectionMap>(EMPTY_COLLECTIONS);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddInitialType, setQuickAddInitialType] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [privacyUnlocked, setPrivacyUnlocked] = useState(false);
  const [activeAccessUser, setActiveAccessUser] = useState<ActiveAccessUser | null>(() => getCachedActiveUser());
  const hydrated = loadedUser === (activeAccessUser?.userId ?? null);
  const dataRef = useRef(data);
  dataRef.current = data;

  const [cloudAvailable, setCloudAvailable] = useState(false);
  useEffect(() => {
    if (window.My2027Android) return;
    fetch("/api/health", { cache: "no-store" })
      .then(response => response.json())
      .then(result => setCloudAvailable(Boolean(result.integrations?.cloudAccounts)))
      .catch(() => setCloudAvailable(false));
  }, []);

  // Keep active user synchronized with AccessGate / login / logout events
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncUser = (event?: Event) => {
      const next =
        event instanceof CustomEvent
          ? ((event.detail as ActiveAccessUser | null) ?? null)
          : getCachedActiveUser();
      setActiveAccessUser((prev) =>
        prev?.userId === next?.userId && prev?.codeId === next?.codeId ? prev : next
      );
    };
    syncUser();
    window.addEventListener(ACTIVE_USER_CHANGE_EVENT, syncUser);
    window.addEventListener("storage", syncUser);
    return () => {
      window.removeEventListener(ACTIVE_USER_CHANGE_EVENT, syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  const notify = useCallback(
    (text: string, tone: ToastMessage["tone"] = "success", undoAction?: () => void) => {
      const id = uid();
      setToasts((prev) => [...prev.slice(-3), { id, text, tone, undoAction }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, undoAction ? 6000 : 3500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const openQuickAdd = useCallback((type?: string) => {
    setQuickAddInitialType(type || null);
    setQuickAddOpen(true);
  }, []);

  // Hydrate from isolated per-user IndexedDB whenever activeAccessUser changes
  useEffect(() => {
    let active = true;
    const userNamespace = activeAccessUser?.userId || null;
    // The offline APK has always used the original, unnamespaced IndexedDB.
    setActiveStorageNamespace(window.My2027Android ? null : userNamespace);
    setLoadedUser(undefined);
    setPrivacyUnlocked(false);
    setData(EMPTY_COLLECTIONS);
    setProfile(createDefaultProfile());
    setPreferences(createDefaultPreferences());
    setAuditLog([]);
    setSyncPendingCount(0);

    (async () => {
      try {
        if (!userNamespace) {
          // Wait until user activates an access code before loading private collections
          return;
        }
        const storedProfile = await idbGet<UserProfile>("profile");
        const storedPrefs = await idbGet<UserPreferences>("preferences");
        const storedCols = await idbGet<Partial<CollectionMap>>("collections");
        const queue = await idbGetSyncQueue();
        const audit = await idbGetAuditLog();

        if (!active) return;

        let resolvedProfile = storedProfile ?? {
          ...createDefaultProfile(),
          id: userNamespace,
          firstVisitPending: true,
          fullName: activeAccessUser?.label && activeAccessUser.label !== "مستخدمة" ? activeAccessUser.label : "",
        };
        if (!storedProfile) {
          await idbSet("profile", resolvedProfile);
        }

        const account = window.My2027Android ? null : await cloudRequest("get-session").catch(() => null);
        const user = account?.user;
        if (user) {
          resolvedProfile = {
            ...resolvedProfile, id: user.id, email: user.email,
            fullName: resolvedProfile.fullName || user.name || "", isGuest: false,
          };
        } else if (!resolvedProfile.isGuest) {
          resolvedProfile = { ...resolvedProfile, id: userNamespace, email: "", isGuest: true };
        }

        if (!active) return;
        setProfile(resolvedProfile);
        if (storedPrefs) {
          let nextPrefs: UserPreferences = {
            ...createDefaultPreferences(),
            ...storedPrefs,
            planSlug: "premium",
            enabledModules: { ...DEFAULT_ENABLED_MODULES, ...(storedPrefs.enabledModules || {}) },
          };
          const blushKey = `my2027_blush_v1_${userNamespace}`;
          if (typeof window !== "undefined" && !window.localStorage.getItem(blushKey)) {
            window.localStorage.setItem(blushKey, "1");
            if (nextPrefs.themeId === "botanical" && resolvedProfile.firstVisitPending === undefined) {
              nextPrefs = { ...nextPrefs, themeId: "soft-pink" };
              await idbSet("preferences", nextPrefs);
            }
          }
          // Upgrade only the unchanged original layout, keeping personalised pages intact.
          const layout = nextPrefs.dashboardLayout;
          if (layout?.every((w,i) => w.visible && w.order === i) &&
              layout.map(w => w.id).join(",") === "greeting,todays_focus,daily_overview,smart_insights,prayers,mood_gratitude,water_focus,year_progress,daily_quote") {
            nextPrefs.dashboardLayout = DEFAULT_DASHBOARD_WIDGETS;
          }
          setPreferences(nextPrefs);
        }
        if (storedCols) {
          setData({ ...EMPTY_COLLECTIONS, ...storedCols });
        }
        setSyncPendingCount(queue.length);
        setAuditLog(audit);
      } catch (err) {
        console.error("Hydration failed:", err);
      } finally {
        if (active) setLoadedUser(userNamespace);
      }
    })();

    return () => {
      active = false;
    };
  }, [activeAccessUser?.userId, activeAccessUser?.label]);

  // Register Service Worker + online/offline listeners
  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    const onOnline = () => {
      setIsOnline(true);
      notify("عاد الاتصال بالإنترنت.", "info");
    };
    const onOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    if (!window.My2027Android && "serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [notify]);

  // Apply theme, direction, font, dark mode, card style, reduced motion to <html> & <body>
  useEffect(() => {
    if (typeof document === "undefined") return;
    const html = document.documentElement;
    const body = document.body;
    const locale = profile.preferredLanguage || "ar";
    const dir = getDirection(locale);
    html.lang = locale;
    html.dir = dir;

    const prefersDark =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    const applyPalette = (isDark: boolean) => {
      const palette = resolvePalette(preferences.themeId, isDark, preferences.customTheme);
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", palette.bg);

      html.style.setProperty("--bg", palette.bg);
      html.style.setProperty("--surface", palette.surface);
      html.style.setProperty("--surface-alt", palette.surfaceAlt);
      html.style.setProperty("--primary", palette.primary);
      html.style.setProperty("--primary-text", palette.primaryText);
      html.style.setProperty("--secondary", palette.secondary);
      html.style.setProperty("--accent", palette.accent);
      html.style.setProperty("--text", palette.text);
      html.style.setProperty("--muted", palette.muted);
      html.style.setProperty("--border", palette.border);

      const fontObj = FONT_OPTIONS.find((f) => f.id === preferences.fontFamily) || FONT_OPTIONS[0];
      html.style.setProperty(
        "--app-font",
        locale === "ar"
          ? `${fontObj.cssVar}, "Cairo", "Tajawal", system-ui, sans-serif`
          : `"Inter", system-ui, -apple-system, sans-serif`
      );

      html.setAttribute("data-card-style", preferences.cardStyle);
      html.setAttribute("data-reduced-motion", String(preferences.reducedMotion));
      // A naturally dark theme can still be using its daytime palette.
      html.dataset.paletteVariant = isDark ? "dark" : "light";
      html.setAttribute("data-color-mode", isDarkPalette(palette) ? "dark" : "light");
      body.setAttribute("data-ramadan-theme", String(preferences.ramadanThemeEnabled));
    };

    if (preferences.colorMode === "sunset") {
      const hour = new Date().getHours();
      applyPalette(hour >= 18 || hour < 6);
      import("@/lib/domain/prayer")
        .then(({ calculatePrayerTimes }) => {
          try {
            const now = new Date();
            const pt = calculatePrayerTimes(
              toISODate(now, profile.timezone),
              profile.latitude,
              profile.longitude,
              profile.timezone,
              preferences.prayerSettings
            );
            const nowMin = timeToMinutes(getLocalHHMM(now, profile.timezone));
            const maghribMin = timeToMinutes(pt.maghrib);
            const fajrMin = timeToMinutes(pt.fajr);
            applyPalette(nowMin >= maghribMin || nowMin < fajrMin);
          } catch {
            // keep hour fallback
          }
        })
        .catch(() => {});
      return;
    }

    const isDark =
      preferences.colorMode === "dark" ||
      (preferences.colorMode === "system" && prefersDark);
    applyPalette(isDark);
  }, [
    profile.preferredLanguage,
    profile.timezone,
    profile.latitude,
    profile.longitude,
    preferences,
  ]);

  const persistCollections = useCallback(async (next: CollectionMap) => {
    await idbSet("collections", next);
  }, []);

  const logAudit = useCallback(
    async (eventType: string, resourceType: string, summary: string, resourceId?: string) => {
      const entry: AuditEntry = {
        id: uid(),
        eventType,
        resourceType,
        resourceId,
        timestamp: new Date().toISOString(),
        summary,
      };
      await idbLogAudit(entry);
      setAuditLog((prev) => [entry, ...prev].slice(0, 100));
    },
    []
  );

  const enqueueRemoteSync = useCallback(
    async (collection: string, entityId: string, operation: "upsert" | "delete", payload?: unknown) => {
      if (profile.isGuest) return;
      await idbEnqueueSync({
        id: `${collection}:${entityId}`,
        collection,
        entityId,
        operation,
        payload,
        updatedAt: new Date().toISOString(),
        retries: 0,
      });
      const q = await idbGetSyncQueue();
      setSyncPendingCount(q.length);
    },
    [profile.isGuest]
  );

  const updateProfile = useCallback(async (patch: Partial<UserProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch, updatedAt: new Date().toISOString() };
      idbSet("profile", next).catch(() => {});
      return next;
    });
  }, []);

  const finishWelcome = useCallback(async (name: string, themeId: UserPreferences["themeId"]) => {
    const owner = activeAccessUser?.userId;
    if (!hydrated || !owner || !name.trim() || owner !== getCachedActiveUser()?.userId) {
      throw new Error("Profile not ready");
    }
    const updatedAt = new Date().toISOString();
    const nextProfile = { ...profile, fullName: name.trim(), firstVisitPending: false, updatedAt };
    const nextPrefs = { ...preferences, themeId, updatedAt };
    await saveWelcome(nextProfile, nextPrefs);
    if (owner !== getCachedActiveUser()?.userId) return;
    setProfile(nextProfile);
    setPreferences(nextPrefs);
  }, [activeAccessUser, hydrated, profile, preferences]);

  const updatePreferences = useCallback(async (patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch, updatedAt: new Date().toISOString() };
      idbSet("preferences", next).catch(() => {});
      return next;
    });
  }, []);

  const upsertItem = useCallback(
    async <K extends CollectionName>(collection: K, item: CollectionMap[K][number]) => {
      const typedItem = item as { id: string; userId?: string; updatedAt?: string; createdAt?: string; goalId?: string };
      const now = new Date().toISOString();
      const record = {
        ...typedItem,
        userId: typedItem.userId || profile.id,
        createdAt: typedItem.createdAt || now,
        updatedAt: now,
      };

      const prevList = (dataRef.current[collection] as unknown[]) || [];
      const idx = prevList.findIndex((x) => (x as { id: string }).id === record.id);
      const nextList =
        idx >= 0
          ? prevList.map((x, i) => (i === idx ? record : x))
          : [record, ...prevList];

      const nextData: CollectionMap = { ...dataRef.current, [collection]: nextList };

      // Connected planning rule: auto-update linked goal progress when task changes
      if (collection === "tasks" && record.goalId) {
        const linkedGoal = nextData.goals.find((g) => g.id === record.goalId);
        if (linkedGoal && linkedGoal.autoProgress && linkedGoal.measurementType === "percentage") {
          const linkedTasks = nextData.tasks.filter((t) => t.goalId === linkedGoal.id && !t.deletedAt);
          const pct = calculateGoalProgress({ ...linkedGoal, currentValue: 0 }, linkedTasks);
          nextData.goals = nextData.goals.map((g) =>
            g.id === linkedGoal.id ? { ...g, currentValue: pct, updatedAt: now } : g
          );
        }
      }

      dataRef.current = nextData;
      setData(nextData);
      await persistCollections(nextData);
      await enqueueRemoteSync(collection, record.id, "upsert", record);
    },
    [profile.id, persistCollections, enqueueRemoteSync]
  );

  const removeItem = useCallback(
    async <K extends CollectionName>(collection: K, id: string, allowUndo = false) => {
      const prevList = (dataRef.current[collection] as { id: string }[]) || [];
      const removed = prevList.find((x) => x.id === id);
      const nextList = prevList.filter((x) => x.id !== id);
      const nextData: CollectionMap = { ...dataRef.current, [collection]: nextList };
      dataRef.current = nextData;
      setData(nextData);
      await persistCollections(nextData);
      await enqueueRemoteSync(collection, id, "delete");

      if (allowUndo && removed) {
        notify("تم الحذف.", "info", () => {
          upsertItem(collection, removed as CollectionMap[K][number]);
        });
      }
    },
    [persistCollections, enqueueRemoteSync, notify, upsertItem]
  );

  const replaceCollection = useCallback(
    async <K extends CollectionName>(collection: K, items: CollectionMap[K]) => {
      const nextData: CollectionMap = { ...dataRef.current, [collection]: items };
      dataRef.current = nextData;
      setData(nextData);
      await persistCollections(nextData);
    },
    [persistCollections]
  );

  const loadDemoData = useCallback(async () => {
    const { generateDemoDataset } = await import("@/lib/db/demo-seed");
    const demo = generateDemoDataset(profile.id);
    const nextData: CollectionMap = {
      ...dataRef.current,
      ...demo,
    };
    setData(nextData);
    await persistCollections(nextData);
    await updateProfile({ demoModeEnabled: true });
    await logAudit("demo_loaded", "workspace", "Loaded optional demo dataset");
    notify("تم تحميل البيانات التجريبية الاختيارية.", "info");
  }, [profile.id, persistCollections, updateProfile, logAudit, notify]);

  const clearDemoOrAllData = useCallback(async () => {
    await idbClearAll();
    const freshProfile = createDefaultProfile();
    const freshPrefs = createDefaultPreferences();
    setProfile(freshProfile);
    setPreferences(freshPrefs);
    setData(EMPTY_COLLECTIONS);
    setAuditLog([]);
    setSyncPendingCount(0);
    await idbSet("profile", freshProfile);
    await idbSet("preferences", freshPrefs);
    notify("تم مسح جميع البيانات المحلية.", "info");
  }, [notify]);

  const exportAllDataJSON = useCallback(
    (
      includeSensitive = {
        journal: true,
        health: true,
        cycle: false,
        spiritual: true,
        finance: true,
      }
    ) => {
      const cols: Partial<CollectionMap> = { ...dataRef.current };
      if (!includeSensitive.journal) {
        delete cols.folioPages;
        delete cols.lifeRecords;
        delete cols.journalEntries;
        delete cols.gratitudeEntries;
        delete cols.moodEntries;
      }
      if (!includeSensitive.health) {
        if(cols.lifeRecords) cols.lifeRecords=cols.lifeRecords.filter(r=>r.section!=="medical");
        delete cols.waterEntries;
        delete cols.sleepEntries;
        delete cols.exerciseEntries;
        delete cols.mealPlans;
        delete cols.careRoutines;
      }
      if (!includeSensitive.cycle) {
        delete cols.cycleEntries;
      }
      if (!includeSensitive.spiritual) {
        if(cols.lifeRecords) cols.lifeRecords=cols.lifeRecords.filter(r=>r.section!=="makeup");
        delete cols.prayerEntries;
        delete cols.quranPlans;
        delete cols.quranReflections;
        delete cols.memorizationEntries;
        delete cols.adhkarProgress;
        delete cols.duaEntries;
        delete cols.fastingEntries;
        delete cols.charityEntries;
        delete cols.ramadanPlans;
        delete cols.tasbihEntries;
      }
      if (!includeSensitive.finance) {
        if (cols.lifeRecords) cols.lifeRecords = cols.lifeRecords.filter(r => !["savings", "eid", "wedding", "trip", "occasions"].includes(r.section));
        delete cols.transactions;
        delete cols.budgets;
        delete cols.savingsGoals;
        delete cols.financeSubscriptions;
        delete cols.debts;
        delete cols.wishlists;
        delete cols.envelopes;
      }

      return JSON.stringify(
        {
          app: "MY 2027",
          exportedAt: new Date().toISOString(),
          profile,
          preferences: { ...preferences, privacyLockHash: undefined, privacyLockSalt: undefined },
          collections: cols,
        },
        null,
        2
      );
    },
    [profile, preferences]
  );

  const importDataJSON = useCallback(
    async (json: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const parsed = JSON.parse(json);
        if (!parsed || typeof parsed !== "object" || !parsed.collections) {
          return { ok: false, error: "تنسيق الملف غير صالح — تأكد أنه ملف نسخة احتياطية من MY 2027." };
        }
        const merged: CollectionMap = { ...EMPTY_COLLECTIONS, ...dataRef.current };
        for (const key of Object.keys(EMPTY_COLLECTIONS) as CollectionName[]) {
          if (Array.isArray(parsed.collections[key])) {
            (merged as unknown as Record<string, unknown>)[key] = parsed.collections[key];
          }
        }
        if (parsed.profile && typeof parsed.profile === "object") {
          const safeProfile: UserProfile = {
            ...profile,
            ...parsed.profile,
            id: profile.id,
            firstVisitPending: profile.firstVisitPending,
            role: profile.role, isGuest: profile.isGuest, email: profile.email,
            updatedAt: new Date().toISOString(),
          };
          setProfile(safeProfile);
          await idbSet("profile", safeProfile);
        }
        if (parsed.preferences && typeof parsed.preferences === "object") {
          const safePrefs: UserPreferences = {
            ...preferences,
            ...parsed.preferences,
            widgetEnabled: preferences.widgetEnabled, backgroundReminders: preferences.backgroundReminders, localBackup: preferences.localBackup,
            privacyLockHash: preferences.privacyLockHash,
            privacyLockSalt: preferences.privacyLockSalt,
          };
          setPreferences(safePrefs);
          await idbSet("preferences", safePrefs);
        }
        setData(merged);
        await persistCollections(merged);
        await logAudit("data_imported", "workspace", "Imported JSON backup");
        return { ok: true };
      } catch {
        return { ok: false, error: "تعذر قراءة ملف JSON." };
      }
    },
    [persistCollections, logAudit, profile, preferences]
  );

  const syncNow = useCallback(async () => {
    if (profile.isGuest || !navigator.onLine || !activeAccessUser) {
      notify("سجّلي الدخول واتّصلي بالإنترنت أولًا.", "warning");
      return;
    }
    const owner = profile.id;
    const local = dataRef.current;
    const baseline = "synced-" + owner;
    const headers = { "x-planner-account": owner };
    function checkCurrent() {
      if (dataRef.current !== local || getCachedActiveUser()?.codeId !== activeAccessUser?.codeId) throw Error();
    }
    try {
      const response = await fetch("/api/sync", { headers, cache: "no-store" });
      if (!response.ok) throw Error();
      const remote = await response.json();
      checkCurrent();
      const previous = await idbGet<CollectionMap>(baseline);
      const queue = await idbGetSyncQueue();
      const merged = mergeSnapshot(local, remote.collections, previous ?? {});
      checkCurrent();
      const written = await fetch("/api/sync", {
        method: "PUT", headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ revision: remote.revision, collections: merged }),
      });
      if (written.status === 409) {
        notify("تغيّرت النسخة السحابية. أعيدي المزامنة لدمج التغييرات.", "warning");
        return;
      }
      if (!written.ok) throw Error();
      checkCurrent();
      await persistCollections(merged);
      checkCurrent();
      await idbSet(baseline, merged);
      checkCurrent();
      dataRef.current = merged;
      setData(merged);
      for (const item of queue) {
        if (getCachedActiveUser()?.codeId !== activeAccessUser.codeId) return;
        await idbRemoveSyncItem(item.id);
      }
      setSyncPendingCount((await idbGetSyncQueue()).length);
      notify("تمّت مزامنة سجلات المفكّرة.");
    } catch {
      notify("لم تكتمل المزامنة. تحقّقي من الاتصال وإعدادات الحساب ثم أعيدي المحاولة.", "warning");
    }
  }, [profile.id, profile.isGuest, activeAccessUser, notify, persistCollections]);

  const signOutLocal = useCallback(async () => {
    if (!window.My2027Android) {
      await fetch("/api/google-calendar", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disconnect" }),
      }).catch(() => {});
    }
    if (!profile.isGuest && !window.My2027Android) {
      try {
        await cloudRequest("sign-out", {});
      } catch {
        notify("تعذّر تسجيل الخروج من الحساب. تحقّقي من الاتصال.", "warning");
        return;
      }
    }
    await updateProfile({ isGuest: true, email: "", id: `guest-${uid()}` });
    notify("تم تسجيل الخروج مع الاحتفاظ بنسختك المحلية.", "info");
  }, [updateProfile, notify, profile.isGuest]);

  const switchAccessCode = useCallback(async () => {
    if (!window.My2027Android) await cloudRequest("sign-out", {}).catch(() => {});
    await fetch("/api/access/logout", { method: "POST" }).catch(() => {});
    clearCachedActiveUser();
    setActiveStorageNamespace(null);
    setActiveAccessUser(null);
    setPrivacyUnlocked(false);
    setData(EMPTY_COLLECTIONS);
    setProfile(createDefaultProfile());
    setPreferences(createDefaultPreferences());
    notify("تم تسجيل الخروج من الكود. بياناتكِ محفوظة بأمان عند العودة بنفس الكود.", "info");
  }, [notify]);

  const dict = MESSAGES[profile.preferredLanguage || "ar"];
  const dir = getDirection(profile.preferredLanguage || "ar");

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      isOnline,
      syncPendingCount,
      cloudAvailable,
      profile,
      preferences,
      data,
      dict,
      dir,
      quickAddOpen,
      setQuickAddOpen,
      quickAddInitialType,
      openQuickAdd,
      toasts,
      notify,
      dismissToast,
      finishWelcome,
      updateProfile,
      updatePreferences,
      upsertItem,
      removeItem,
      replaceCollection,
      loadDemoData,
      clearDemoOrAllData,
      exportAllDataJSON,
      importDataJSON,
      syncNow,
      privacyUnlocked,
      unlockPrivacy: () => setPrivacyUnlocked(true),
      lockPrivacy: () => setPrivacyUnlocked(false),
      auditLog,
      logAudit,
      signOutLocal,
      activeAccessUser,
      switchAccessCode,
    }),
    [
      hydrated,
      isOnline,
      syncPendingCount,
      cloudAvailable,
      profile,
      preferences,
      data,
      dict,
      dir,
      quickAddOpen,
      quickAddInitialType,
      openQuickAdd,
      toasts,
      notify,
      dismissToast,
      finishWelcome,
      updateProfile,
      updatePreferences,
      upsertItem,
      removeItem,
      replaceCollection,
      loadDemoData,
      clearDemoOrAllData,
      exportAllDataJSON,
      importDataJSON,
      syncNow,
      privacyUnlocked,
      auditLog,
      logAudit,
      signOutLocal,
      activeAccessUser,
      switchAccessCode,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
