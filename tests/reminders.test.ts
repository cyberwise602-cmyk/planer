import { afterEach, describe, expect, it, vi } from "vitest";
import { getDailySlotsForReminder, getDueReminders, getNextReminderOccurrence, getReminderSchedule } from "@/lib/domain/reminders";
import { makeAlert, showDeviceAlert } from "@/components/reminders/alerts";
import type { SmartReminder } from "@/types/models";

const reminder: SmartReminder = {
  id: "a", userId: "u", title: "قراءة", kind: "reading", message: "موعد القراءة",
  enabled: true, scheduleType: "fixed_times", times: ["00:15", "10:00"], daysOfWeek: [5],
  soundEnabled: true, accentColor: "", createdAt: "", updatedAt: "",
};
const quiet = { quietStart: "22:00", quietEnd: "07:00" };
const zone = "Africa/Algiers";
const friday = new Date("2027-01-14T23:15:00Z");

describe("Reminder schedule and delivery", () => {
  it("uses profile date and weekday at midnight, including trigger deduplication", () => {
    const [match] = getDueReminders([reminder], friday, null, undefined, zone);
    expect(match.triggerKey).toBe("2027-01-15@00:15");
    expect(getDueReminders([{ ...reminder, lastTriggeredKey: match.triggerKey }], friday, null, undefined, zone)).toEqual([]);
    expect(getDueReminders([reminder], friday, null, undefined, "UTC")).toEqual([]);
  });

  it("skips quiet slots and searches through the next selected weekday", () => {
    const now = new Date("2027-01-15T09:30Z");
    expect(getNextReminderOccurrence(reminder, now, null, zone, quiet)).toMatchObject({ daysAhead: 7, hhmm: "10:00" });
    expect(getDueReminders([reminder], friday, null, quiet, zone)).toHaveLength(0);
    expect(getDueReminders([reminder], friday, null, { ...quiet, quietEnabled: false }, zone)).toHaveLength(1);
    expect(getNextReminderOccurrence({ ...reminder, times: ["22:30"] }, now, null, zone, quiet)).toBeNull();
  });

  it("excludes invalid and repeated clock values", () => {
    const slots = getDailySlotsForReminder({ ...reminder, times: ["12:61", "24:00", "08:00", "08:00", "07:00"] });
    expect(slots.map(s => s.hhmm)).toEqual(["07:00", "08:00"]);
  });

  it("delivers simultaneous reminders, ignoring disabled ones", () => {
    const due = getDueReminders([reminder, { ...reminder, id: "b" }, { ...reminder, id: "c", enabled: false }], friday, null, undefined, zone);
    expect(due.map(d => d.reminder.id)).toEqual(["a", "b"]);
  });

  it("snoozes across midnight without replaying old alerts or duplicating a regular slot", () => {
    const snoozed = { ...reminder, daysOfWeek: [4], snoozedUntil: friday.toISOString() };
    expect(getNextReminderOccurrence(snoozed, new Date("2027-01-14T22:55Z"), null, zone)).toMatchObject({ isTomorrow: true, minutesUntil: 20 });
    expect(getDueReminders([snoozed], new Date(friday.getTime() - 1), null, undefined, zone)).toHaveLength(0);
    expect(getDueReminders([snoozed], friday, null, undefined, zone)[0].slotLabel).toBe("بعد الغفوة");
    expect(getDueReminders([snoozed], new Date(friday.getTime() + 120000), null, undefined, zone)).toHaveLength(0);
    const [match] = getDueReminders([{ ...reminder, snoozedUntil: friday.toISOString() }], friday, null, undefined, zone);
    expect(getDueReminders([{ ...reminder, lastTriggeredKey: match.triggerKey }], friday, null, undefined, zone)).toHaveLength(0);
  });

  it("orders upcoming reminders and uses actual prayer times for the next day", () => {
    const prayer: SmartReminder = { ...reminder, kind: "prayer", scheduleType: "prayer", prayers: ["fajr"], daysOfWeek: [6] };
    const [first, second] = getReminderSchedule([reminder, prayer], new Date("2027-01-15T10:00Z"),
      { latitude: 36.75, longitude: 3.05, timezone: zone },
      { method: "MuslimWorldLeague", madhab: "Shafi", adjustments: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } }, quiet);
    expect(first.next).toMatchObject({ label: "الفجر", daysAhead: 1 });
    expect(second.next?.daysAhead).toBe(7);
  });
});

describe("Device notifications", () => {
  const item = makeAlert("u", "water", "ماء", "كوب", "/health/water");
  afterEach(() => vi.unstubAllGlobals());
  it("requires both opt-in and permission, then sends a silent tagged notification with a destination", async () => {
    const showNotification = vi.fn();
    const permission = { permission: "denied" };
    vi.stubGlobal("window", { Notification: permission });
    vi.stubGlobal("Notification", permission);
    vi.stubGlobal("navigator", { serviceWorker: { getRegistration: async () => ({ active: true, showNotification }) } });
    expect(await showDeviceAlert(item, true, true)).toBe(false);
    permission.permission = "granted";
    expect(await showDeviceAlert(item, false, true)).toBe(false);
    expect(showNotification).not.toHaveBeenCalled();
    expect(await showDeviceAlert(item, true, false)).toBe(true);
    expect(showNotification).toHaveBeenCalledWith("ماء", expect.objectContaining({
      silent: true, data: { url: "/health/water" }, tag: item.id,
    }));
  });
  it("keeps in-app notifications available without browser APIs", async () => {
    expect(await showDeviceAlert(item, true, true)).toBe(false);
  });
});
