import { describe, expect, it } from "vitest";
import { clockFor, pendingEntries, reminderTimeline } from "@/lib/domain/reminder-timeline";
import { getNextReminderOccurrence } from "@/lib/domain/reminders";
import { taskFor } from "@/lib/domain/planner";
import { devicePreview, makeAlert } from "@/components/reminders/alerts";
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
