"use client";
import React, { useEffect } from "react";
import { useApp } from "@/context/AppContext";
import { getDailySlotsForReminder, isWithinQuietHours } from "@/lib/domain/reminders";
import { calculatePrayerTimes } from "@/lib/domain/prayer";
import { addDays, parseISODate, toISODate } from "@/lib/domain/dates";

function clockFor(zone: string) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return (day: string, time: string) => {
    const local = Date.parse(day + "T" + time + ":00Z");
    if (!Number.isFinite(local)) return NaN;
    let at = local;
    for (let i = 0; i < 2; i++) {
      const parts = Object.fromEntries(fmt.formatToParts(at).map(({ type, value }) => [type, Number(value)]));
      at += local - Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    }
    return at;
  };
}
export function DeviceDiary() {
  const { data, preferences, profile, hydrated } = useApp();
  useEffect(() => {
    const bridge = typeof window !== "undefined" ? window.My2027Android : undefined;
    if (!bridge?.updateDiary || !hydrated) return;
    function refresh() {
      let zone = profile.timezone;
      let zonedTime;
      try {
        zonedTime = clockFor(zone);
      } catch {
        zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        zonedTime = clockFor(zone);
      }
      const today = toISODate(new Date(), zone);
      const tasks: Record<string, string> = {};
      if (preferences.widgetEnabled)
        for (const task of data.tasks) {
          if (
            !task.dueDate ||
            task.dueDate < today ||
            task.deletedAt ||
            ["archived", "completed"].includes(task.status)
          )
            continue;
          const text = tasks[task.dueDate] || "";
          if (text.split("\n").length <= 3) tasks[task.dueDate] = text + "♡  " + task.title.slice(0, 60) + "\n";
        }
      const alarms: { at: number; title: string; body: string; sound: boolean }[] = [];
      const quiet = preferences.notificationSettings;
      if (preferences.backgroundReminders)
        for (let i = 0; i < 14; i++) {
          const date = addDays(today, i);
          const dow = parseISODate(date).getDay();
          let prayer;
          try {
            prayer = calculatePrayerTimes(
              date,
              profile.latitude,
              profile.longitude,
              zone,
              preferences.prayerSettings,
            );
          } catch {}
          for (const r of data.reminders) {
            if (!r.enabled) continue;
            const add = (at: number) => {
              if (at > Date.now()) alarms.push({ at, title: r.title, body: r.message, sound: r.soundEnabled });
            };
            if (!i && r.snoozedUntil) add(Date.parse(r.snoozedUntil));
            if (r.daysOfWeek.length && !r.daysOfWeek.includes(dow)) continue;
            for (const s of getDailySlotsForReminder(r, prayer)) {
              if (
                r.kind !== "prayer" &&
                quiet.quietEnabled !== false &&
                isWithinQuietHours(s.hhmm, quiet.quietStart, quiet.quietEnd)
              )
                continue;
              add(zonedTime(date, s.hhmm));
            }
          }
        }
      bridge?.updateDiary(
        JSON.stringify({ zone, tasks: preferences.widgetEnabled ? tasks : undefined, alarms }),
      );
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [data.tasks, data.reminders, profile, preferences, hydrated]);
  return null;
}

export function AndroidSettings() {
  const { preferences, updatePreferences } = useApp();
  const [allowed, set] = React.useState(false);
  const bridge = typeof window !== "undefined" ? window.My2027Android : undefined;
  useEffect(() => {
    const refresh = () => set(!!bridge?.alertsAllowed?.());
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [bridge]);
  if (!bridge?.updateDiary) return null;
  return (
    <section className="folio-card space-y-3">
      <label className="spread">
        عرض عناوين مهام اليوم على الشاشة الرئيسية
        <input
          type="checkbox"
          checked={!!preferences.widgetEnabled}
          onChange={(e) => updatePreferences({ widgetEnabled: e.target.checked })}
        />
      </label>
      <small>أضيفي أداة My 2027 من قائمة الأدوات على هاتفكِ.</small>
      <label className="spread">
        تذكيرات أندرويد عند إغلاق التطبيق
        <input
          type="checkbox"
          checked={!!preferences.backgroundReminders}
          onChange={(e) => {
            if (e.target.checked) bridge.enableAlerts();
            updatePreferences({ backgroundReminders: e.target.checked });
          }}
        />
      </label>
      <small>
        تُجدول التذكيرات للأسبوعين القادمين عند استخدام المفكّرة. قد يؤخّرها توفير البطارية.{" "}
        {preferences.backgroundReminders && !allowed && "يرجى السماح بالإشعارات من إعدادات الهاتف."}
      </small>
    </section>
  );
}
