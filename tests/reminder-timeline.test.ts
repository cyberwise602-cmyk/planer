import { describe, expect, it } from "vitest";
import { clockFor, pendingEntries, reminderTimeline } from "@/lib/domain/reminder-timeline";
import { getNextReminderOccurrence } from "@/lib/domain/reminders";
import { taskFor } from "@/lib/domain/planner";
import { devicePreview, makeAlert } from "@/components/reminders/alerts";
import { WILAYAS } from "@/lib/domain/wilayas";
import { calculatePrayerTimes } from "@/lib/domain/prayer";
import type { CalendarEvent, NotificationSettings, PrayerSettings, SmartReminder } from "@/types/models";

const profile = { latitude: 36.75, longitude: 3.05, timezone: "Africa/Algiers" };
const settings: NotificationSettings = {
  enabled: false, quietStart: "22:00", quietEnd: "07:00",
  categories: { tasks: true, calendar: true, habits: true, prayers: false, water: false, reviews: true, bills: true, letters: true, deadlines: true },
};
const prayerSettings: PrayerSettings = {
  method: "MuslimWorldLeague", madhab: "Shafi", adjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
};
const once: SmartReminder = {
  id: "a", userId: "me", createdAt: "", updatedAt: "", kind: "custom", title: "موعد",
  enabled: true, soundEnabled: true, scheduleType: "once", onceDate: "2027-01-15", times: ["10:00"],
  daysOfWeek: [1], message: "خاص", accentColor: "",
};
const task = { ...taskFor("me", "اتصال", "2027-01-15"), dueTime: "10:00" };
const event: CalendarEvent = {
  id: "b", title: "لقاء", userId: "me", createdAt: "", updatedAt: "", startAt: "2027-01-15T10:00:00",
  endAt: "2027-01-15T11:00:00", category: "work", color: "", description: "", isBirthday: false,
  timezone: profile.timezone, allDay: false, rrule: "FREQ=DAILY;COUNT=2", notes: "",
};
const start = Date.parse("2027-01-14T22:00Z");
const end = Date.parse("2027-01-16T22:00Z");
function timeline(reminders: SmartReminder[], tasks = [task], calendarEvents = [event], notificationSettings = settings) {
  return reminderTimeline({ reminders, tasks, calendarEvents }, profile, { notificationSettings, prayerSettings }, start, end);
}

describe("unified reminder agenda", () => {
  it("orders linked events and tasks, and fires a one-off only on its date, regardless of weekday", () => {
    const entries = timeline([once]);
    expect(entries.map(e => [e.source, e.hhmm])).toEqual([
      ["calendar", "09:45"], ["tasks", "09:50"], ["reminders", "10:00"], ["calendar", "09:45"],
    ]);
    expect(entries[2].at).toBe(Date.parse("2027-01-15T09:00Z"));
    expect(getNextReminderOccurrence(once, new Date(end), null, profile.timezone)).toBeNull();
  });
  it("suppresses quiet hours, disabled sources, completed tasks and all-day events", () => {
    expect(timeline([{ ...once, times: ["23:30"] }], [{ ...task, status: "completed" }], [{ ...event, allDay: true }])).toEqual([]);
    expect(timeline([], [task], [event], { ...settings, categories: { ...settings.categories, tasks: false, calendar: false } })).toEqual([]);
  });
  it("handles midnight lead times, snooze collisions, and DST gaps", () => {
    const entries = timeline([{ ...once, snoozedUntil: "2027-01-15T09:00:10Z" }], [{...task, dueTime: "00:05"}], [], { ...settings, quietEnabled: false });
    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({ date: "2027-01-14", hhmm: "23:55" });
    expect(entries[1].slotLabel).toBe("بعد الغفوة");
    expect(clockFor("Europe/Paris")("2027-03-28", "02:30")).toBeNaN();
  });
  it("recovers recent missed slots only once and respects opt-out", () => {
    const entries = timeline([once], [], []);
    const { at, id } = entries[0];
    expect(pendingEntries(entries, at + 90000, start, true, new Set())).toHaveLength(1);
    expect(pendingEntries(entries, at + 90000, start, false, new Set())).toHaveLength(0);
    expect(pendingEntries(entries, at + 86400001, start, true, new Set())).toHaveLength(0);
    expect(pendingEntries(entries, at, start, true, new Set([id]))).toHaveLength(0);
    expect(pendingEntries(entries, at, start, false, new Set())).toHaveLength(1);
  });
  it("hides lock screen text without changing the inbox", () => {
    const alert = makeAlert("me", "custom", once.title, once.message);
    expect(devicePreview(alert, true)).toMatchObject({ title: "MY 2027", linkPath: "/notifications" });
    expect(alert.body).toBe("خاص");
  });
});

describe("automatic adhan and water alerts", () => {
  const from = Date.parse("2027-01-15T00:00:00+01:00");
  const through = from + 86400000 - 1;
  const both = { ...settings, categories: { ...settings.categories, prayers: true, water: true } };
  const cup = {
    id: "drink", userId: "me", entryDate: "2027-01-15", amountMl: 250, dailyTargetMl: 2000,
    createdAt: "2027-01-15T11:00:00+01:00", updatedAt: "",
  };
  const plan = (waterEntries: typeof cup[] = [], notificationSettings = both, reminders: SmartReminder[] = [],
    waterTargetMl = 2000, waterServingMl = 250) =>
    reminderTimeline({ reminders, tasks: [], calendarEvents: [], waterEntries }, profile,
      { prayerSettings, notificationSettings, waterTargetMl, waterServingMl }, from, through);
  const water = (entries: ReturnType<typeof plan>) => entries.filter(m => m.source === "water");

  it("uses the five local prayer times, including Fajr in quiet hours, without duplicating manual alerts", () => {
    const manual: SmartReminder = { ...once, kind: "prayer", scheduleType: "prayer", daysOfWeek: [] };
    const entries = plan([], both, [manual]).filter(m => m.reminder.kind === "prayer");
    expect(entries.map(m => m.reminder.title)).toEqual(["أذان الفجر", "أذان الظهر", "أذان العصر", "أذان المغرب", "أذان العشاء"]);
    expect(entries.every(m => m.source === "adhan" && m.reminder.soundEnabled)).toBe(true);
    expect(entries[0].hhmm < "07:00").toBe(true);
    expect(plan([], settings)).toEqual([]);
    expect(plan([], { ...both, adhanEnabledAt: new Date(entries[1].at + 1).toISOString() })
      .filter(m => m.source === "adhan")).toHaveLength(3);
  });

  it("matches all displayed times across wilayas and leaves the early reminder independent", () => {
    const firstTimes = new Set<number>();
    for (const city of WILAYAS) {
      const location = { latitude: city.lat, longitude: city.lon, timezone: city.timezone };
      const times = calculatePrayerTimes("2027-01-15", city.lat, city.lon, city.timezone, prayerSettings);
      const alerts = reminderTimeline({ reminders: [], tasks: [], calendarEvents: [] }, location,
        { prayerSettings, notificationSettings: both }, from, through).filter(m => m.source === "adhan");
      expect(alerts.map(m => m.hhmm)).toEqual([times.fajr, times.dhuhr, times.asr, times.maghrib, times.isha]);
      firstTimes.add(alerts[0].at);
    }
    expect(firstTimes.size).toBeGreaterThan(1);
    const early: SmartReminder = { ...once, kind: "prayer", scheduleType: "prayer", daysOfWeek: [], prayerOffsetMinutes: -10 };
    const entries = plan([], both, [early]).filter(m => m.reminder.kind === "prayer");
    expect(entries).toHaveLength(10);
    expect(entries[1].at - entries[0].at).toBe(600000);
  });

  it("reschedules from the last cup, respects portions, quiet hours and stops at the target", () => {
    expect(water(plan())).toHaveLength(8);
    expect(water(plan([], both, [], 1000, 500))).toHaveLength(2);
    const after = water(plan([cup]));
    expect(after[0].at).toBeGreaterThanOrEqual(Date.parse(cup.createdAt) + 3600000);
    expect(after.at(-1)!.hhmm <= "21:30").toBe(true);
    expect(water(plan([{ ...cup, amountMl: 2000 }]))).toEqual([]);
    const quiet = water(plan([], { ...both, quietStart: "09:00", quietEnd: "15:00" }));
    expect(quiet.every(m => m.hhmm < "09:00" || m.hhmm >= "15:00")).toBe(true);
    expect(pendingEntries(after, after[0].at + 60000, from, true, new Set())).toEqual([]);
    const tomorrow = reminderTimeline({ reminders: [], tasks: [], calendarEvents: [], waterEntries: [{ ...cup, amountMl: 2000 }] },
      profile, { notificationSettings: both, prayerSettings }, through + 1, through + 86400000);
    expect(water(tomorrow)[0].hhmm).toBe("08:30");
  });

  it("does not let a snooze survive another drink, disabling water, or a completed goal", () => {
    const snoozed = { ...both, waterSnooze: { from: "2027-01-15T10:55:00+01:00", until: "2027-01-15T11:05:00+01:00" } };
    expect(water(plan([], snoozed))[0].hhmm).toBe("11:05");
    expect(water(plan([cup], snoozed))[0].hhmm).toBe("12:30");
    expect(water(plan([cup], snoozed, [], 250))).toEqual([]);
    expect(water(plan([], { ...snoozed, categories: settings.categories }))).toEqual([]);
  });
});
