import { addDays, diffDays, parseISODate, toISODate } from "./dates";
import { calculatePrayerTimes } from "./prayer";
import type { NotificationSettings, PrayerSettings, ReminderKind, SmartReminder, UserProfile } from "@/types/models";
import type { CalculatedPrayerTimes } from "./prayer";

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function getLocalHHMM(date: Date, timeZone?: string): string {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(date);
      const h = parts.find((p) => p.type === "hour")?.value ?? "00";
      const m = parts.find((p) => p.type === "minute")?.value ?? "00";
      return `${h === "24" ? "00" : h}:${m}`;
    } catch {
      // fall through
    }
  }
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

/**
 * Correctly handles both overnight quiet hours (e.g. 22:30 -> 07:00)
 * and same-day quiet windows (e.g. 13:00 -> 15:00).
 */
export function isWithinQuietHours(hhmm: string, quietStart?: string, quietEnd?: string): boolean {
  if (!quietStart || !quietEnd || quietStart === quietEnd) return false;
  const cur = timeToMinutes(hhmm);
  const start = timeToMinutes(quietStart);
  const end = timeToMinutes(quietEnd);
  if (start < end) {
    return cur >= start && cur < end;
  }
  // Overnight wrap (e.g. 22:00 .. 07:00)
  return cur >= start || cur < end;
}

export const PRAYER_LABELS_AR: Record<"fajr" | "dhuhr" | "asr" | "maghrib" | "isha", string> = {
  fajr: "الفجر",
  dhuhr: "الظهر",
  asr: "العصر",
  maghrib: "المغرب",
  isha: "العشاء",
};

export interface ReminderSlot {
  minuteOfDay: number;
  hhmm: string;
  label?: string;
}

/**
 * Generates all scheduled trigger slots (minute of day 0..1439) for a reminder on a given day.
 */
export function getDailySlotsForReminder(
  reminder: SmartReminder,
  prayerTimes?: CalculatedPrayerTimes | null
): ReminderSlot[] {
  if (reminder.scheduleType === "interval") {
    const start = timeToMinutes(reminder.activeStart || "08:00");
    const end = timeToMinutes(reminder.activeEnd || "22:00");
    const step = Math.max(15, reminder.intervalMinutes || 60);
    if (end <= start) return [];
    const slots: ReminderSlot[] = [];
    for (let m = start; m <= end; m += step) {
      slots.push({ minuteOfDay: m, hhmm: minutesToTime(m) });
    }
    return slots;
  }

  if (reminder.scheduleType === "fixed_times" || reminder.scheduleType === "once") {
    return Array.from(new Set(reminder.times || []))
      .filter((t) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t))
      .map((t) => ({ minuteOfDay: timeToMinutes(t), hhmm: t }))
      .sort((a, b) => a.minuteOfDay - b.minuteOfDay);
  }

  if (reminder.scheduleType === "prayer" && prayerTimes) {
    const offset = reminder.prayerOffsetMinutes ?? 0;
    const selected = reminder.prayers?.length
      ? reminder.prayers
      : (["fajr", "dhuhr", "asr", "maghrib", "isha"] as const);
    return selected
      .map((pKey) => {
        const baseMin = timeToMinutes(prayerTimes[pKey]);
        const target = ((baseMin + offset) % 1440 + 1440) % 1440;
        return {
          minuteOfDay: target,
          hhmm: minutesToTime(target),
          label: PRAYER_LABELS_AR[pKey],
        };
      })
      .sort((a, b) => a.minuteOfDay - b.minuteOfDay);
  }

  return [];
}

export interface NextOccurrence {
  hhmm: string;
  minutesUntil: number;
  label?: string;
  isTomorrow: boolean;
  daysAhead: number;
}

type QuietHours = Partial<Pick<NotificationSettings, "quietStart" | "quietEnd" | "quietEnabled">>;

function muted(r: SmartReminder, time: string, quiet?: QuietHours) {
  return r.kind !== "prayer" && quiet?.quietEnabled !== false &&
    isWithinQuietHours(time, quiet?.quietStart, quiet?.quietEnd);
}

export function getNextReminderOccurrence(
  reminder: SmartReminder,
  now: Date,
  prayerTimes?: CalculatedPrayerTimes | null | ((date: string) => CalculatedPrayerTimes | null),
  timeZone?: string,
  quiet?: QuietHours
): NextOccurrence | null {
  if (!reminder.enabled) return null;
  const today = toISODate(now, timeZone);
  const nowMin = timeToMinutes(getLocalHHMM(now, timeZone));
  const weekday = parseISODate(today).getDay();
  if (reminder.snoozedUntil) {
    const snooze = new Date(reminder.snoozedUntil);
    if (snooze > now) {
      const hhmm = getLocalHHMM(snooze, timeZone);
      const daysAhead = diffDays(today, toISODate(snooze, timeZone));
      if (!muted(reminder, hhmm, quiet)) return {
        hhmm, daysAhead, isTomorrow: daysAhead === 1,
        minutesUntil: Math.ceil((snooze.getTime() - now.getTime()) / 60000),
        label: "بعد الغفوة",
      };
    }
  }

  if (reminder.scheduleType === "once") {
    const slot = getDailySlotsForReminder(reminder)[0];
    if (!slot || !reminder.onceDate || muted(reminder, slot.hhmm, quiet)) return null;
    const daysAhead = diffDays(today, reminder.onceDate);
    const minutesUntil = daysAhead * 1440 + slot.minuteOfDay - nowMin;
    if (!(minutesUntil > 0)) return null;
    return { hhmm: slot.hhmm, daysAhead, minutesUntil, isTomorrow: daysAhead === 1 };
  }
  const fixed = reminder.scheduleType !== "prayer" ? getDailySlotsForReminder(reminder) : null;
  for (let daysAhead = 0; daysAhead <= 7; daysAhead++) {
    if (reminder.daysOfWeek.length && !reminder.daysOfWeek.includes((weekday + daysAhead) % 7)) continue;
    const slots = fixed ?? getDailySlotsForReminder(reminder,
      typeof prayerTimes === "function" ? prayerTimes(addDays(today, daysAhead)) : prayerTimes);
    const next = slots.find(s => (daysAhead > 0 || s.minuteOfDay > nowMin) && !muted(reminder, s.hhmm, quiet));
    if (next) return {
      hhmm: next.hhmm, label: next.label, daysAhead, isTomorrow: daysAhead === 1,
      minutesUntil: daysAhead * 1440 + next.minuteOfDay - nowMin,
    };
  }
  return null;
}

// Share a single calculation per date across all prayer reminders on a screen.
export function getReminderSchedule(
  reminders: SmartReminder[], now: Date,
  profile: Pick<UserProfile, "latitude" | "longitude" | "timezone">,
  prayerSettings: PrayerSettings, quiet: QuietHours
) {
  const cache = new Map<string, CalculatedPrayerTimes>();
  function prayers(date: string) {
    try {
      const times = cache.get(date) ?? calculatePrayerTimes(date, profile.latitude, profile.longitude, profile.timezone, prayerSettings);
      cache.set(date, times);
      return times;
    } catch {
      return null;
    }
  }
  return reminders.map(reminder => ({
    reminder, next: getNextReminderOccurrence(reminder, now, prayers, profile.timezone, quiet),
  })).sort((a, b) => (a.next?.minutesUntil ?? Infinity) - (b.next?.minutesUntil ?? Infinity) ||
    Number(b.reminder.enabled) - Number(a.reminder.enabled));
}

export interface DueReminderMatch {
  reminder: SmartReminder;
  triggerKey: string;
  slotLabel?: string;
  hhmm: string;
}

/**
 * Returns enabled reminders due at the current minute (respecting quiet hours,
 * days of week, snooze, and trigger deduplication).
 */
export function getDueReminders(
  reminders: SmartReminder[],
  now: Date,
  prayerTimes?: CalculatedPrayerTimes | null,
  quietHours?: QuietHours,
  timeZone?: string
): DueReminderMatch[] {
  const hhmm = getLocalHHMM(now, timeZone);
  const nowMin = timeToMinutes(hhmm);
  const dateKey = toISODate(now, timeZone);
  const dow = parseISODate(dateKey).getDay();
  const due: DueReminderMatch[] = [];

  for (const r of reminders) {
    if (!r.enabled || muted(r, hhmm, quietHours)) continue;
    // An explicit snooze may cross midnight. Don't replay stale snoozes on a later visit.
    if (r.snoozedUntil) {
      const elapsed = now.getTime() - Date.parse(r.snoozedUntil);
      if (elapsed < 0) continue;
      if (elapsed < 60000) {
        const triggerKey = `${dateKey}@${hhmm}`;
        if (r.lastTriggeredKey !== triggerKey) {
          due.push({ reminder: r, triggerKey, slotLabel: "بعد الغفوة", hhmm });
        }
        continue;
      }
    }
    if (r.scheduleType === "once" ? r.onceDate !== dateKey : r.daysOfWeek.length && !r.daysOfWeek.includes(dow)) continue;
    const slots = getDailySlotsForReminder(r, prayerTimes);
    const hit = slots.find((s) => s.minuteOfDay === nowMin);
    if (!hit) continue;

    const triggerKey = `${dateKey}@${hit.hhmm}`;
    if (r.lastTriggeredKey === triggerKey) continue;

    due.push({
      reminder: r,
      triggerKey,
      slotLabel: hit.label,
      hhmm: hit.hhmm,
    });
  }

  return due;
}

export interface ReminderPreset {
  id: string;
  kind: ReminderKind;
  title: string;
  message: string;
  scheduleType: SmartReminder["scheduleType"];
  intervalMinutes?: number;
  activeStart?: string;
  activeEnd?: string;
  times?: string[];
  prayers?: ("fajr" | "dhuhr" | "asr" | "maghrib" | "isha")[];
  prayerOffsetMinutes?: number;
  accentColor: string;
  linkPath: string;
  subtitle: string;
}

export const REMINDER_PRESETS: ReminderPreset[] = [
  {
    id: "preset-water",
    kind: "water",
    title: "مُذكّر شرب الماء",
    message: "خذي لحظة لشرب كوب من الماء.",
    scheduleType: "interval",
    intervalMinutes: 90,
    activeStart: "08:30",
    activeEnd: "21:30",
    accentColor: "#A65C43",
    linkPath: "/health/water",
    subtitle: "كل 90 دقيقة • 08:30 – 21:30",
  },
  {
    id: "preset-prayer",
    kind: "prayer",
    title: "مُذكّر مواقيت الصلاة",
    message: "اقترب وقت الصلاة، تهيّئي بهدوء.",
    scheduleType: "prayer",
    prayers: ["fajr", "dhuhr", "asr", "maghrib", "isha"],
    prayerOffsetMinutes: -10,
    accentColor: "#1E4D40",
    linkPath: "/spiritual/prayers",
    subtitle: "تلقائي قبل كل أذان بـ 10 دقائق",
  },
  {
    id: "preset-adhkar",
    kind: "adhkar",
    title: "أذكار الصباح والمساء",
    message: "دقائق قصيرة للطمأنينة والذكر.",
    scheduleType: "fixed_times",
    times: ["07:00", "17:30"],
    accentColor: "#B69148",
    linkPath: "/spiritual",
    subtitle: "07:00 صباحًا • 17:30 مساءً",
  },
  {
    id: "preset-stretch",
    kind: "stretch",
    title: "إراحة العين والتمدد",
    message: "أريحي عينيك عن الشاشة وتمدّدي لدقيقتين.",
    scheduleType: "interval",
    intervalMinutes: 60,
    activeStart: "09:00",
    activeEnd: "18:00",
    accentColor: "#3E6250",
    linkPath: "/health/exercise",
    subtitle: "كل ساعة • أثناء وقت العمل",
  },
  {
    id: "preset-reading",
    kind: "reading",
    title: "ورد القراءة أو القرآن",
    message: "15 دقيقة قراءة هادئة تغذّي يومك.",
    scheduleType: "fixed_times",
    times: ["21:00"],
    accentColor: "#9A6B2F",
    linkPath: "/library",
    subtitle: "يوميًا الساعة 21:00",
  },
  {
    id: "preset-sleep",
    kind: "sleep",
    title: "الاستعداد لنوم هادئ",
    message: "خفّفي الإضاءة واتركي الهاتف لراحة أعمق.",
    scheduleType: "fixed_times",
    times: ["21:45"],
    accentColor: "#6B5878",
    linkPath: "/health/sleep",
    subtitle: "يوميًا الساعة 21:45",
  },
  {
    id: "preset-medicine",
    kind: "medicine",
    title: "الدواء أو الفيتامينات",
    message: "تذكير لطيف بموعد جرعتك اليومية.",
    scheduleType: "fixed_times",
    times: ["09:00", "21:00"],
    accentColor: "#2C4E68",
    linkPath: "/health",
    subtitle: "09:00 و 21:00 (قابل للتخصيص)",
  },
];

export function formatMinutesUntilAr(minutes: number): string {
  if (minutes >= 1440) {
    const days = Math.floor(minutes / 1440);
    return days === 1 ? "بعد يوم" : days === 2 ? "بعد يومين" : `بعد ${days} أيام`;
  }
  if (minutes < 1) return "الآن";
  if (minutes < 60) return `بعد ${minutes} د`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) return h === 1 ? "بعد ساعة" : h === 2 ? "بعد ساعتين" : `بعد ${h} س`;
  return `بعد ${h} س و${m} د`;
}
