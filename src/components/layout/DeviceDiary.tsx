"use client";
import React, { useEffect } from "react";
import { useApp } from "@/context/AppContext";
import { reminderTimeline } from "@/lib/domain/reminder-timeline";
import { toISODate } from "@/lib/domain/dates";

export function DeviceDiary() {
  const { data, preferences, profile, hydrated } = useApp();
  useEffect(() => {
    const bridge = typeof window !== "undefined" ? window.My2027Android : undefined;
    if (!bridge?.updateDiary || !hydrated) return;
    function refresh() {
      const zone = profile.timezone;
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
      const now = Date.now();
      const hidden = preferences.notificationSettings.hidePreview;
      const alarms = preferences.backgroundReminders
        ? reminderTimeline(data, profile, preferences, now + 1, now + 14 * 86400000).map(({ at, reminder }) => ({
            at, sound: reminder.soundEnabled, title: hidden ? "MY 2027" : reminder.title,
            body: hidden ? "لديكِ تذكير جديد." : reminder.message,
          }))
        : [];
      bridge?.updateDiary(
        JSON.stringify({ zone, tasks: preferences.widgetEnabled ? tasks : undefined, alarms }),
      );
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [data.tasks, data.calendarEvents, data.reminders, profile, preferences, hydrated]);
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
