import type { CalendarEvent, NotificationSettings, PrayerSettings, SmartReminder, Task, UserProfile, WaterEntry } from "@/types/models";
import { addDays, parseISODate, toISODate } from "./dates";
import { occurrences } from "./planner";
import { calculatePrayerTimes } from "./prayer";
import { getDailySlotsForReminder, getLocalHHMM, isWithinQuietHours, minutesToTime, timeToMinutes } from "./reminders";

type Sources = { reminders: SmartReminder[]; tasks: Task[]; calendarEvents: CalendarEvent[]; waterEntries?: WaterEntry[] };
type Location = Pick<UserProfile, "latitude" | "longitude" | "timezone"> & { id?: string };
type Options = { notificationSettings: NotificationSettings; prayerSettings: PrayerSettings; waterTargetMl?: number; waterServingMl?: number };

export type TimelineEntry = {
  id: string;
  at: number;
  hhmm: string;
  date: string;
  source: "reminders" | "tasks" | "calendar" | "adhan" | "water";
  reminder: SmartReminder;
  slotLabel?: string;
};

// Anchor the plan to the last drink, never to the current time. Reopening
// the app or refreshing the agenda must not keep moving the next alert.
function waterPlan(date: string, entries: WaterEntry[], zone: string, options: Options) {
  const target = Math.max(250, options.waterTargetMl ?? 2000);
  const serving = Math.max(50, options.waterServingMl ?? 250);
  const remaining = target - entries.reduce((sum, e) => sum + e.amountMl, 0);
  if (remaining <= 0) return [];
  const last = entries.reduce((at, e) => Math.max(at, Date.parse(e.createdAt) || 0), 0);
  const settings = options.notificationSettings;
  const enabled = Date.parse(settings.waterEnabledAt ?? "");
  const start = 8 * 60 + 30;
  const end = 21 * 60 + 30;
  const cups = Math.ceil(remaining / serving);
  const minute = (at: number) => timeToMinutes(getLocalHHMM(new Date(at), zone));
  const anchor = last ? minute(last) : 0;
  // Spread remaining cups across the day, keeping at least an hour between prompts.
  const gap = Math.max(60, Math.floor((end - anchor) / cups));
  const first = Math.max(start,
    enabled && toISODate(new Date(enabled), zone) === date ? minute(enabled) + 15 : 0,
    last ? anchor + gap : 0);
  const step = Math.max(60, Math.floor((end - first) / Math.max(1, cups - 1)));
  const times: string[] = [];
  const snooze = settings.waterSnooze;
  let next = first;
  if (snooze && last < Date.parse(snooze.from) && toISODate(new Date(snooze.until), zone) === date) {
    const until = minute(Date.parse(snooze.until));
    times.push(minutesToTime(until));
    next = Math.max(first, until + 60);
  }
  for (let m = next; m <= end && times.length < cups; m += step) times.push(minutesToTime(m));
  return times;
}

// Resolve wall time in the planner's zone, skipping hours lost during a DST change.
export function clockFor(zone: string) {
  try { new Intl.DateTimeFormat("en-GB", { timeZone: zone }); }
  catch { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; }
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  return (day: string, time: string) => {
    const local = Date.parse(day + "T" + time + ":00Z");
    if (!Number.isFinite(local)) return NaN;
    let at = local;
    for (let i = 0; i < 3; i++) {
      const p = Object.fromEntries(fmt.formatToParts(at).map(({ type, value }) => [type, Number(value)]));
      const delta = local - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
      if (!delta) return at;
      at += delta;
    }
    return NaN;
  };
}

export function reminderTimeline(
  data: Sources, profile: Location, options: Options, from: number, through: number,
): TimelineEntry[] {
  const zone = profile.timezone;
  const local = clockFor(zone);
  const settings = options.notificationSettings;
  const first = toISODate(new Date(from), zone);
  const last = toISODate(new Date(through), zone);
  const entries = new Map<string, TimelineEntry>();
  const enabled = data.reminders.filter(r => r.enabled);
  const adhan = settings.categories?.prayers;
  const water = settings.categories?.water;
  const drinks = new Map<string, WaterEntry[]>();
  if (water) for (const entry of data.waterEntries ?? []) {
    if (entry.entryDate < first || entry.entryDate > last) continue;
    const day = drinks.get(entry.entryDate) ?? [];
    day.push(entry);
    drinks.set(entry.entryDate, day);
  }
  function automatic(kind: "water" | "prayer", title: string, message: string): SmartReminder {
    const prayer = kind === "prayer";
    const stamp = (prayer ? settings.adhanEnabledAt : settings.waterEnabledAt) ?? "";
    return {
      id: kind, userId: profile.id ?? "", title, message, kind, enabled: true, soundEnabled: true,
      createdAt: stamp, updatedAt: stamp, scheduleType: prayer ? "prayer" : "fixed_times",
      daysOfWeek: [], accentColor: "var(--primary)", linkPath: prayer ? "/spiritual/prayers" : "/health/water",
    };
  }
  function add(source: TimelineEntry["source"], reminder: SmartReminder, at: number, slotLabel?: string) {
    if (!Number.isFinite(at) || at < from || at > through) return;
    if ((source === "adhan" || source === "water") && at < Date.parse(reminder.createdAt)) return;
    const date = toISODate(new Date(at), zone);
    const hhmm = getLocalHHMM(new Date(at), zone);
    if (reminder.kind !== "prayer" && settings.quietEnabled !== false &&
      isWithinQuietHours(hhmm, settings.quietStart, settings.quietEnd)) return;
    const id = [source, reminder.id, date, hhmm].join(":");
    if (!entries.has(id)) entries.set(id, { id, source, reminder, at, date, hhmm, slotLabel });
  }
  for (const r of enabled) {
    if (r.snoozedUntil) add("reminders", r, Date.parse(r.snoozedUntil), "بعد الغفوة");
  }
  const hasPrayer = adhan || enabled.some(r => r.scheduleType === "prayer");
  const call = automatic("prayer", "الأذان", "حان وقت الصلاة");
  const drink = automatic("water", "تذكير بشرب الماء", "خذي استراحة لشرب الماء وسجّلي كوبكِ.");
  for (let date = first; date <= last; date = addDays(date, 1)) {
    const dow = parseISODate(date).getDay();
    let prayers = null;
    if (hasPrayer) {
      try {
        prayers = calculatePrayerTimes(date, profile.latitude, profile.longitude, zone, options.prayerSettings);
      } catch { /* A location error must not suppress unrelated reminders. */ }
    }
    if (adhan && prayers) {
      for (const slot of getDailySlotsForReminder(call, prayers)) {
        add("adhan", { ...call, title: "أذان " + slot.label }, local(date, slot.hhmm));
      }
    }
    if (water) {
      for (const time of waterPlan(date, drinks.get(date) ?? [], zone, options))
        add("water", drink, local(date, time));
    }
    for (const r of enabled) {
      if (r.scheduleType === "once" ? date !== r.onceDate : r.daysOfWeek.length && !r.daysOfWeek.includes(dow)) continue;
      for (const slot of getDailySlotsForReminder(r, prayers)) {
        const at = local(date, slot.hhmm);
        if (r.snoozedUntil && at < Date.parse(r.snoozedUntil)) continue;
        add("reminders", r, at, slot.label);
      }
    }
  }

  function linked(source: "tasks" | "calendar", item: Task | CalendarEvent, at: number, lead: number) {
    const label = source === "tasks" ? "مهمة" : "موعد";
    const message = lead ? `${label} · ${getLocalHHMM(new Date(at), zone)}` : `حان وقت ال${label}`;
    add(source, {
      id: item.id, userId: item.userId, createdAt: item.createdAt, updatedAt: item.updatedAt,
      title: item.title, message, linkPath: "/" + source, enabled: true, soundEnabled: true,
      kind: "custom", scheduleType: "once", daysOfWeek: [], accentColor: "var(--primary)",
    }, at - lead * 60000, label);
  }

  if (settings.categories?.tasks) {
    for (const t of data.tasks) {
      if (t.deletedAt || t.status === "completed" || t.status === "archived") continue;
      if (t.reminderAt) linked("tasks", t, Date.parse(t.reminderAt), 0);
      else if (t.dueDate && t.dueTime) linked("tasks", t, local(t.dueDate, t.dueTime), settings.taskLeadMinutes ?? 10);
    }
  }
  if (settings.categories?.calendar) {
    for (const e of occurrences(data.calendarEvents, addDays(first, -1), addDays(last, 2))) {
      if (e.allDay) continue;
      const at = /(?:Z|[+-]\d\d:\d\d)$/.test(e.startAt) ? Date.parse(e.startAt)
        : (e.timezone && e.timezone !== zone ? clockFor(e.timezone) : local)(e.startAt.slice(0, 10), e.startAt.slice(11, 16));
      linked("calendar", e, at, e.reminderMinutes ?? settings.eventLeadMinutes ?? 15);
    }
  }
  const list = [...entries.values()].sort((a, b) => a.at - b.at);
  const calls = new Set(list.filter(m => m.source === "adhan").map(m => m.at));
  const automaticWater = new Set(list.filter(m => m.source === "water").map(m => m.at));
  return list.filter(m => {
    if (m.reminder.kind === "water" && calls.has(m.at)) return false;
    if (m.source !== "reminders") return true;
    if (m.reminder.kind === "prayer") return !calls.has(m.at);
    if (m.reminder.kind === "water") return !automaticWater.has(m.at);
    return true;
  });
}

// Alerts in the last minute are live. Older ones are recorded silently only
// if the source already existed at that time and the device was away.
export function pendingEntries(
  timeline: TimelineEntry[], now: number, lastCheck: number, catchUp: boolean, handled: Set<string>,
) {
  const after = Math.max(lastCheck, now - 86400000);
  return timeline.filter(m => {
    if (m.at > now || handled.has(m.id)) return false;
    if (m.reminder.lastTriggeredKey === m.date + "@" + m.hhmm) return false;
    if (now - m.at < 60000) return true;
    if (m.source === "water") return false;
    return catchUp && m.at > after && !(Date.parse(m.reminder.updatedAt) > m.at);
  });
}
