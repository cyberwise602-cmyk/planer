import type { CalendarEvent, NotificationSettings, PrayerSettings, SmartReminder, Task, UserProfile } from "@/types/models";
import { addDays, parseISODate, toISODate } from "./dates";
import { occurrences } from "./planner";
import { calculatePrayerTimes } from "./prayer";
import { getDailySlotsForReminder, getLocalHHMM, isWithinQuietHours } from "./reminders";

type Sources = { reminders: SmartReminder[]; tasks: Task[]; calendarEvents: CalendarEvent[] };
type Location = Pick<UserProfile, "latitude" | "longitude" | "timezone">;
type Options = { notificationSettings: NotificationSettings; prayerSettings: PrayerSettings };

export type TimelineEntry = {
  id: string;
  at: number;
  hhmm: string;
  date: string;
  source: "reminders" | "tasks" | "calendar";
  reminder: SmartReminder;
  slotLabel?: string;
};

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
  function add(source: TimelineEntry["source"], reminder: SmartReminder, at: number, slotLabel?: string) {
    if (!Number.isFinite(at) || at < from || at > through) return;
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
  const hasPrayer = enabled.some(r => r.scheduleType === "prayer");
  for (let date = first; date <= last; date = addDays(date, 1)) {
    const dow = parseISODate(date).getDay();
    let prayers = null;
    if (hasPrayer) {
      try {
        prayers = calculatePrayerTimes(date, profile.latitude, profile.longitude, zone, options.prayerSettings);
      } catch { /* A location error must not suppress unrelated reminders. */ }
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
  return [...entries.values()].sort((a, b) => a.at - b.at);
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
    return catchUp && m.at > after && !(Date.parse(m.reminder.updatedAt) > m.at);
  });
}
