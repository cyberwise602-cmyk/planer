import { describe, expect, it } from "vitest";
import {
  daysInYear,
  getDatesInYear,
  getRamadanStatus,
  getSleepDurationMinutes,
  getYearProgress,
  isLeapYear,
  normalizeArabic,
} from "@/lib/domain/dates";
import {
  addAmounts,
  getBudgetComparison,
  summarizeTransactionsByCurrency,
  transactionsToCSV,
} from "@/lib/domain/finance";
import { calculateGoalProgress } from "@/lib/domain/goals";
import { calculateHabitStats } from "@/lib/domain/habits";
import { calculatePrayerTimes, getNextPrayerInfo } from "@/lib/domain/prayer";
import { SURAHS, VERIFIED_ADHKAR, estimateKhatmahCompletionDate } from "@/lib/domain/quran";
import { estimateNextCycle } from "@/lib/domain/cycle";
import { exportEventsToICS, parseICS } from "@/lib/domain/ics";
import { aiProposalSchema, getAIProviderStatus } from "@/lib/domain/ai";
import { runGlobalSearch } from "@/lib/domain/search";
import { computeProductivityProgress } from "@/lib/domain/gamification";
import { buildWrappedSummary } from "@/lib/domain/wrapped";
import {
  getDailySlotsForReminder,
  getDueReminders,
  getNextReminderOccurrence,
  isWithinQuietHours,
} from "@/lib/domain/reminders";
import { generateRamadanImsakiya, getHijriDayInfo } from "@/lib/domain/hijri";
import { getDocumentExpiryStatus } from "@/lib/domain/documents";
import {
  HOLIDAYS_2027,
  computeNextRecurrenceDate,
  getCountdownStatus,
  getHolidaysForDate,
  getHolidaysForMonth,
} from "@/lib/domain/holidays2027";
import type { DocumentReminder, Goal, Habit, HabitEntry, SmartReminder, Task, Transaction } from "@/types/models";

describe("Calendar, Leap Years & Ramadan", () => {
  it("handles 2027 (365 days) and 2028 leap year (366 days)", () => {
    expect(isLeapYear(2027)).toBe(false);
    expect(daysInYear(2027)).toBe(365);
    expect(getDatesInYear(2027)).toHaveLength(365);

    expect(isLeapYear(2028)).toBe(true);
    expect(daysInYear(2028)).toBe(366);
    expect(getDatesInYear(2028)).toHaveLength(366);
  });

  it("calculates accurate year progress before, during, and after 2027", () => {
    const before = getYearProgress(2027, "2026-12-25");
    expect(before.status).toBe("upcoming");
    expect(before.daysUntilStart).toBe(7);

    const mid = getYearProgress(2027, "2027-07-02");
    expect(mid.status).toBe("active");
    expect(mid.dayOfYear).toBe(183);
    expect(mid.daysRemaining).toBe(182);

    const after = getYearProgress(2027, "2028-01-05");
    expect(after.status).toBe("past");
    expect(after.percentCompleted).toBe(100);
  });

  it("supports configurable Ramadan provisional start date", () => {
    const pre = getRamadanStatus("2027-02-08", 30, "2027-02-01");
    expect(pre.phase).toBe("before");
    expect(pre.daysUntilStart).toBe(7);

    const during = getRamadanStatus("2027-02-08", 30, "2027-02-10");
    expect(during.phase).toBe("during");
    expect(during.currentDay).toBe(3);

    const custom = getRamadanStatus("2027-02-09", 29, "2027-02-09");
    expect(custom.currentDay).toBe(1);
    expect(custom.daysRemaining).toBe(28);
  });

  it("calculates overnight sleep duration accurately", () => {
    expect(getSleepDurationMinutes("23:00", "06:30")).toBe(450);
    expect(getSleepDurationMinutes("01:00", "08:00")).toBe(420);
  });

  it("normalizes Arabic text properly for search", () => {
    expect(normalizeArabic("إِنجازٌ مُستَمِرّةٌ")).toBe("انجاز مستمره");
    expect(normalizeArabic("أحمد")).toBe("احمد");
  });
});

describe("Prayer Times & Quran", () => {
  it("calculates real astronomical prayer times for Algiers", () => {
    const pt = calculatePrayerTimes("2027-01-15", 36.7538, 3.0588, "Africa/Algiers", {
      method: "MuslimWorldLeague",
      madhab: "Shafi",
      adjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    });
    expect(pt.fajr).toMatch(/^\d{2}:\d{2}$/);
    expect(pt.dhuhr).toMatch(/^\d{2}:\d{2}$/);
    expect(pt.asr).toMatch(/^\d{2}:\d{2}$/);
    expect(pt.maghrib).toMatch(/^\d{2}:\d{2}$/);
    expect(pt.isha).toMatch(/^\d{2}:\d{2}$/);
    expect(pt.fajr < pt.dhuhr).toBe(true);
    expect(pt.dhuhr < pt.maghrib).toBe(true);

    const mid = getNextPrayerInfo(pt, new Date("2027-01-15T12:00:00Z"), "Africa/Algiers");
    expect(mid.key).toBe("asr");
    expect(mid.minutesRemaining).toBeGreaterThan(0);

    const lateNight = getNextPrayerInfo(pt, new Date("2027-01-15T22:00:00Z"), "Africa/Algiers");
    expect(lateNight.key).toBe("fajr");
    expect(lateNight.minutesRemaining).toBeGreaterThan(60);
  });

  it("uses the next day's adjusted Fajr after Isha", () => {
    const times = (date: string) => calculatePrayerTimes(date, 36.7538, 3.0588, "Africa/Algiers", {
      method: "MuslimWorldLeague",
      madhab: "Shafi",
      adjustments: { fajr: 5, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    });
    const today = times("2027-03-15");
    const tomorrow = times("2027-03-16");
    const next = getNextPrayerInfo(today, new Date("2027-03-15T22:00:00Z"));
    const [hour, minute] = tomorrow.fajr.split(":").map(Number);
    expect(tomorrow.fajr).not.toBe(today.fajr);
    expect(next.time).toBe(tomorrow.fajr);
    expect(next.minutesRemaining).toBe(60 + hour * 60 + minute);
  });

  it("includes verified Adhkar across all 5 categories with sources", () => {
    const categories = new Set(VERIFIED_ADHKAR.map((d) => d.category));
    expect(categories.has("morning")).toBe(true);
    expect(categories.has("evening")).toBe(true);
    expect(categories.has("after_prayer")).toBe(true);
    expect(categories.has("sleep")).toBe(true);
    expect(categories.has("daily")).toBe(true);
    expect(VERIFIED_ADHKAR.length).toBeGreaterThanOrEqual(30);
    expect(VERIFIED_ADHKAR.every((d) => d.reference.length > 0)).toBe(true);
  });

  it("has all 114 surahs and accurate khatmah estimator", () => {
    expect(SURAHS).toHaveLength(114);
    expect(SURAHS[0].nameAr).toBe("الفاتحة");
    expect(SURAHS[113].nameAr).toBe("الناس");
    const est = estimateKhatmahCompletionDate(0, 0, 20, "2027-01-01");
    expect(est.remainingPages).toBe(604);
    expect(est.daysNeeded).toBe(31);
  });
});

describe("Finance Arithmetic & Currency Isolation", () => {
  it("avoids floating point errors with integer minor units", () => {
    expect(addAmounts([0.1, 0.2], "USD")).toBe(0.3);
    expect(addAmounts([10000.25, 2500.75], "DZD")).toBe(12501);
  });

  it("never silently combines different currencies", () => {
    const txs: Transaction[] = [
      { id: "1", userId: "u", kind: "income", amount: 50000, currency: "DZD", category: "راتب", description: "", txDate: "2027-01-01", paymentMethod: "transfer", isRecurring: false, notes: "", createdAt: "", updatedAt: "" },
      { id: "2", userId: "u", kind: "expense", amount: 10000, currency: "DZD", category: "طعام", description: "", txDate: "2027-01-02", paymentMethod: "cash", isRecurring: false, notes: "", createdAt: "", updatedAt: "" },
      { id: "3", userId: "u", kind: "income", amount: 200, currency: "EUR", category: "freelance", description: "", txDate: "2027-01-03", paymentMethod: "transfer", isRecurring: false, notes: "", createdAt: "", updatedAt: "" },
    ];
    const dzd = summarizeTransactionsByCurrency(txs, "DZD", "2027-01");
    expect(dzd.income).toBe(50000);
    expect(dzd.expenses).toBe(10000);
    expect(dzd.balance).toBe(40000);

    const eur = summarizeTransactionsByCurrency(txs, "EUR", "2027-01");
    expect(eur.income).toBe(200);
    expect(eur.expenses).toBe(0);

    const comp = getBudgetComparison(
      [{ id: "b1", userId: "u", year: 2027, month: 1, category: "__total__", currency: "DZD", plannedAmount: 12000, alertThresholdPct: 80, createdAt: "", updatedAt: "" }],
      txs,
      2027,
      1,
      "DZD"
    );
    expect(comp[0].remaining).toBe(2000);
    expect(comp[0].isAlert).toBe(true);
    expect(transactionsToCSV(txs)).toContain("DZD");
  });
});

describe("Goals & Gentle Habits", () => {
  it("calculates goal progress for currency, milestones, and linked tasks", () => {
    const baseGoal: Goal = {
      id: "g1", userId: "u", year: 2027, category: "finance", title: "Save", description: "", motivation: "", whyItMatters: "", firstStep: "",
      priority: "high", status: "active", measurementType: "currency", currentValue: 30000, targetValue: 120000, currency: "DZD", autoProgress: false,
      expectedObstacles: "", requiredResources: "", successCriteria: "", personalReward: "", reflectionNotes: "", milestones: [], createdAt: "", updatedAt: "",
    };
    expect(calculateGoalProgress(baseGoal)).toBe(25);

    const msGoal: Goal = {
      ...baseGoal,
      measurementType: "milestones",
      milestones: [
        { id: "m1", title: "A", completed: true },
        { id: "m2", title: "B", completed: false },
      ],
    };
    expect(calculateGoalProgress(msGoal)).toBe(50);

    const linkedTaskGoal: Goal = { ...baseGoal, measurementType: "percentage", currentValue: 0, autoProgress: true };
    const tasks: Task[] = [
      { id: "t1", userId: "u", goalId: "g1", title: "T1", description: "", priority: "medium", status: "completed", isTopThree: false, category: "finance", tags: [], subtasks: [], notes: "", createdAt: "", updatedAt: "" },
      { id: "t2", userId: "u", goalId: "g1", title: "T2", description: "", priority: "medium", status: "todo", isTopThree: false, category: "finance", tags: [], subtasks: [], notes: "", createdAt: "", updatedAt: "" },
    ];
    expect(calculateGoalProgress(linkedTaskGoal, tasks)).toBe(50);
  });

  it("does not punish rest days in habit streaks", () => {
    const habit: Habit = {
      id: "h1", userId: "u", title: "Read", description: "", category: "education", habitKind: "positive",
      frequency: "daily", targetDays: [0, 1, 2, 3, 4, 5, 6], targetCount: 1, difficulty: "easy", restDays: [], color: "#6F8B74", icon: "book", isArchived: false, createdAt: "", updatedAt: "",
    };
    const entries: HabitEntry[] = [
      { id: "1", userId: "u", habitId: "h1", entryDate: "2027-01-10", status: "completed", value: 1, createdAt: "", updatedAt: "" },
      { id: "2", userId: "u", habitId: "h1", entryDate: "2027-01-09", status: "rest", value: 0, createdAt: "", updatedAt: "" },
      { id: "3", userId: "u", habitId: "h1", entryDate: "2027-01-08", status: "completed", value: 1, createdAt: "", updatedAt: "" },
    ];
    const stats = calculateHabitStats(habit, entries, "2027-01-10");
    expect(stats.currentStreak).toBe(2);
    expect(stats.completedToday).toBe(true);
  });
});

describe("ICS, Cycle, AI Validation, Privacy Search & Wrapped", () => {
  it("exports and re-imports ICS calendar events cleanly", () => {
    const ics = exportEventsToICS([
      {
        id: "ev1", userId: "u", title: "Weekly Review", description: "Calm check-in", category: "review", color: "#6F8B74",
        startAt: "2027-01-15T18:00:00.000Z", endAt: "2027-01-15T19:00:00.000Z", allDay: false, timezone: "UTC", isBirthday: false, notes: "", createdAt: "2027-01-01T00:00:00Z", updatedAt: "2027-01-01T00:00:00Z",
      },
    ]);
    const parsed = parseICS(ics);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].title).toBe("Weekly Review");
  });

  it("labels cycle estimates clearly as non-medical", () => {
    const est = estimateNextCycle([
      { id: "c1", userId: "u", startDate: "2027-01-01", endDate: "2027-01-05", symptoms: [], notes: "", createdAt: "", updatedAt: "" },
      { id: "c2", userId: "u", startDate: "2027-01-29", endDate: "2027-02-02", symptoms: [], notes: "", createdAt: "", updatedAt: "" },
    ]);
    expect(est.averageCycleLength).toBe(28);
    expect(est.estimatedNextStart).toBe("2027-02-26");
    expect(est.disclaimer).toContain("وليس تشخيصًا طبيًا");
  });

  it("validates AI action proposals strictly and detects unconfigured provider", () => {
    expect(getAIProviderStatus().configured).toBe(false);
    const valid = aiProposalSchema.safeParse({
      summary: "Plan summary",
      actions: [{ type: "create_task", title: "Read 15 pages", dueDate: "2027-01-10" }],
    });
    expect(valid.success).toBe(true);

    const invalid = aiProposalSchema.safeParse({
      summary: "Bad action",
      actions: [{ type: "delete_database" }],
    });
    expect(invalid.success).toBe(false);
  });

  it("excludes sensitive journal & finance records from search unless opted in", () => {
    const baseData = {
      tasks: [],
      goals: [],
      projects: [],
      notes: [],
      books: [],
      calendarEvents: [],
      memories: [],
      achievements: [],
      courses: [],
      transactions: [
        { id: "tx1", userId: "u", kind: "expense" as const, amount: 100, currency: "DZD" as const, category: "سر", description: "سر مالي", txDate: "2027-01-01", paymentMethod: "cash", isRecurring: false, notes: "", createdAt: "", updatedAt: "" },
      ],
      journalEntries: [
        { id: "j1", userId: "u", entryDate: "2027-01-01", templateType: "free" as const, title: "سر يومي", content: "تفاصيل خاصة", isPrivate: true, tags: [], createdAt: "", updatedAt: "" },
      ],
    };

    const restricted = runGlobalSearch("سر", baseData, { journal: false, finance: false, health: false, cycle: false, spiritual: false });
    expect(restricted).toHaveLength(0);

    const optedIn = runGlobalSearch("سر", baseData, { journal: true, finance: true, health: false, cycle: false, spiritual: false });
    expect(optedIn).toHaveLength(2);
  });

  it("computes non-competitive gamification and real Wrapped summaries", () => {
    const g = computeProductivityProgress({ tasks: [], goals: [], reviews: [], books: [], savingsGoals: [] });
    expect(g.xp).toBe(0);
    expect(g.level).toBe(1);

    const w = buildWrappedSummary(2027, {
      goals: [], tasks: [], focusSessions: [], books: [], courses: [],
      achievements: [], memories: [], moodEntries: [], habits: [], habitEntries: [], savingsGoals: [],
    });
    expect(w.tasksCompleted).toBe(0);
    expect(w.focusHours).toBe(0);
  });
});

describe("Smart Reminders Engine (Water, Prayer, Custom)", () => {
  it("handles overnight and daytime quiet hours accurately", () => {
    expect(isWithinQuietHours("23:30", "22:00", "07:00")).toBe(true);
    expect(isWithinQuietHours("06:15", "22:00", "07:00")).toBe(true);
    expect(isWithinQuietHours("14:00", "22:00", "07:00")).toBe(false);
    expect(isWithinQuietHours("13:30", "13:00", "15:00")).toBe(true);
    expect(isWithinQuietHours("16:00", "13:00", "15:00")).toBe(false);
  });

  it("computes water interval slots and next occurrence cleanly", () => {
    const water: SmartReminder = {
      id: "r-water",
      userId: "u",
      kind: "water",
      title: "شرب الماء",
      message: "كوب ماء",
      enabled: true,
      scheduleType: "interval",
      intervalMinutes: 90,
      activeStart: "08:00",
      activeEnd: "20:00",
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      soundEnabled: true,
      accentColor: "#2C4E68",
      createdAt: "",
      updatedAt: "",
    };
    const slots = getDailySlotsForReminder(water);
    expect(slots[0].hhmm).toBe("08:00");
    expect(slots[1].hhmm).toBe("09:30");
    expect(slots[slots.length - 1].hhmm).toBe("20:00");

    const now = new Date("2027-01-15T09:00:00Z");
    const next = getNextReminderOccurrence(water, now, null, "UTC");
    expect(next?.hhmm).toBe("09:30");
    expect(next?.minutesUntil).toBe(30);
  });

  it("schedules prayer reminders dynamically with pre-adhan offset and deduplicates triggers", () => {
    const pt = calculatePrayerTimes("2027-01-15", 36.7538, 3.0588, "Africa/Algiers", {
      method: "MuslimWorldLeague",
      madhab: "Shafi",
      adjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    });
    const prayerRem: SmartReminder = {
      id: "r-prayer",
      userId: "u",
      kind: "prayer",
      title: "مُذكّر الصلاة",
      message: "اقترب الأذان",
      enabled: true,
      scheduleType: "prayer",
      prayers: ["maghrib"],
      prayerOffsetMinutes: -10,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      soundEnabled: true,
      accentColor: "#1E4D40",
      createdAt: "",
      updatedAt: "",
    };
    // Algiers Maghrib on 2027-01-15 is 17:55 -> -10 min = 17:45 Africa/Algiers (16:45Z)
    const slots = getDailySlotsForReminder(prayerRem, pt);
    expect(slots).toHaveLength(1);
    expect(slots[0].hhmm).toBe("17:45");
    expect(slots[0].label).toBe("المغرب");

    const triggerTime = new Date("2027-01-15T16:45:00Z");
    const dueFirst = getDueReminders([prayerRem], triggerTime, pt, { quietStart: "22:00", quietEnd: "07:00" }, "Africa/Algiers");
    expect(dueFirst).toHaveLength(1);
    expect(dueFirst[0].slotLabel).toBe("المغرب");

    // Deduplication: once triggered with lastTriggeredKey, should not fire again in same minute
    const dueAgain = getDueReminders(
      [{ ...prayerRem, lastTriggeredKey: dueFirst[0].triggerKey }],
      triggerTime,
      pt,
      { quietStart: "22:00", quietEnd: "07:00" },
      "Africa/Algiers"
    );
    expect(dueAgain).toHaveLength(0);
  });
});

describe("Hijri Occasions, Ramadan Imsakiya & Annual Documents", () => {
  it("detects Friday Surah Al-Kahf and Monday/Thursday fasting days", () => {
    // 2027-01-15 is a Friday
    const fri = getHijriDayInfo("2027-01-15");
    expect(fri.isFriday).toBe(true);
    expect(fri.occasionsAr.some((o) => o.includes("الكهف"))).toBe(true);
    expect(fri.day).toBeGreaterThanOrEqual(1);
    expect(fri.day).toBeLessThanOrEqual(30);

    // 2027-01-18 is a Monday
    const mon = getHijriDayInfo("2027-01-18");
    expect(mon.isMonThu).toBe(true);
    expect(mon.occasionsAr.some((o) => o.includes("الإثنين"))).toBe(true);
  });

  it("generates a full 30-day Ramadan Imsakiya with Imsak 10 minutes before Fajr", () => {
    const rows = generateRamadanImsakiya("2027-02-08", 30, 36.7538, 3.0588, "Africa/Algiers", {
      method: "MuslimWorldLeague",
      madhab: "Shafi",
      adjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
    });
    expect(rows).toHaveLength(30);
    expect(rows[0].ramadanDay).toBe(1);
    expect(rows[0].dateIso).toBe("2027-02-08");
    expect(rows[29].ramadanDay).toBe(30);

    const toMin = (hhmm: string) => {
      const [h, m] = hhmm.split(":").map(Number);
      return h * 60 + m;
    };
    expect(toMin(rows[0].fajr) - toMin(rows[0].imsak)).toBe(10);
    expect(rows[0].fajr < rows[0].maghrib).toBe(true);
  });

  it("classifies document expiry statuses accurately", () => {
    const mkDoc = (expiryDate: string, remindDaysBefore = 30): DocumentReminder => ({
      id: "d1",
      userId: "u",
      title: "جواز السفر",
      category: "passport",
      expiryDate,
      remindDaysBefore,
      notes: "",
      createdAt: "",
      updatedAt: "",
    });
    expect(getDocumentExpiryStatus(mkDoc("2027-01-01"), "2027-01-10").status).toBe("expired");
    expect(getDocumentExpiryStatus(mkDoc("2027-01-15"), "2027-01-10").status).toBe("urgent");
    expect(getDocumentExpiryStatus(mkDoc("2027-02-01"), "2027-01-10").status).toBe("soon");
    expect(getDocumentExpiryStatus(mkDoc("2027-10-01"), "2027-01-10").status).toBe("ok");
  });

  it("uses Arabic day forms for upcoming and past countdowns", () => {
    const label = (date: string) => getCountdownStatus(date, "2027-01-05").labelAr;
    expect(label("2027-01-03")).toBe("مضى يومان");
    expect(label("2027-01-02")).toBe("مضى 3 أيام");
    expect(label("2027-01-07")).toBe("بعد يومين");
    expect(label("2027-01-15")).toBe("بعد 10 أيام");
    expect(label("2027-01-16")).toBe("بعد 11 يومًا");
    expect(label("2027-04-15")).toBe("بعد 100 يوم");
  });

  it("provides 2027 holidays, countdown status, and recurring task date calculations", () => {
    expect(HOLIDAYS_2027.length).toBeGreaterThanOrEqual(12);
    expect(getHolidaysForDate("2027-01-12")[0].titleAr).toContain("ينّاير");
    expect(getHolidaysForMonth(2027, 7).some((h) => h.date === "2027-07-05")).toBe(true);

    expect(getCountdownStatus("2027-02-08", "2027-02-08").status).toBe("today");
    expect(getCountdownStatus("2027-02-18", "2027-02-08").daysLeft).toBe(10);
    expect(getCountdownStatus("2027-02-01", "2027-02-08").status).toBe("past");

    expect(computeNextRecurrenceDate("2027-01-31", "monthly")).toBe("2027-02-28");
    expect(computeNextRecurrenceDate("2028-01-31", "monthly")).toBe("2028-02-29");
    expect(computeNextRecurrenceDate("2027-01-14", "weekdays")).toBe("2027-01-17"); // Thu -> Sun (skips Fri/Sat)
    expect(computeNextRecurrenceDate("2027-01-10", "weekly")).toBe("2027-01-17");
  });
});
