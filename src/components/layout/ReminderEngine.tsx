"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Clock, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { calculatePrayerTimes } from "@/lib/domain/prayer";
import { toISODate } from "@/lib/domain/dates";
import { getDueReminders, type DueReminderMatch } from "@/lib/domain/reminders";
import { uid } from "@/lib/utils";
import { makeAlert, playGentleChime, showDeviceAlert } from "@/components/reminders/alerts";
import { ReminderIcon } from "@/components/reminders/ReminderIcon";

type PendingAlert = DueReminderMatch & { notificationId: string };

export function ReminderEngine() {
  const { hydrated, profile, preferences, data, upsertItem, notify } = useApp();
  const [pending, setPending] = useState<PendingAlert[]>([]);
  const triggered = useRef(new Map<string, string>());
  const { notificationSettings: settings, prayerSettings } = preferences;
  const snoozeMinutes = settings.snoozeMinutes ?? 10;

  useEffect(() => {
    if (!hydrated || !data.reminders.some(r => r.enabled)) return;
    function checkDue() {
      const now = new Date();
      let times = null;
      if (data.reminders.some(r => r.enabled && r.scheduleType === "prayer")) {
        try {
          times = calculatePrayerTimes(toISODate(now, profile.timezone), profile.latitude, profile.longitude, profile.timezone, prayerSettings);
        } catch {
          // Other reminders don't depend on prayer calculations.
        }
      }
      const due = getDueReminders(data.reminders, now, times, settings, profile.timezone)
        .filter(m => triggered.current.get(m.reminder.id) !== m.triggerKey);
      if (!due.length) return;

      // Reserve all matches before the first write can restart this effect.
      const batch = due.map(match => {
        const r = match.reminder;
        triggered.current.set(r.id, match.triggerKey);
        const title = match.slotLabel ? `${r.title} — ${match.slotLabel}` : r.title;
        const alert = makeAlert(profile.id, r.kind, title, r.message, r.linkPath);
        return { match, alert };
      });
      setPending(prev => [...prev, ...batch.map(({ match, alert }) => ({ ...match, notificationId: alert.id }))]);
      const foreground = document.visibilityState === "visible";
      if (foreground && due.some(m => m.reminder.soundEnabled)) playGentleChime();
      for (const { match, alert } of batch) {
        const r = match.reminder;
        void showDeviceAlert(alert, settings.enabled, !foreground && r.soundEnabled, `${r.id}-${match.triggerKey}`);
        void Promise.all([
          upsertItem("reminders", { ...r, lastTriggeredKey: match.triggerKey, snoozedUntil: undefined }),
          upsertItem("notifications", alert),
        ]).catch(() => notify("تعذّر حفظ التذكير في سجل الإشعارات.", "warning"));
      }
    }
    checkDue();
    const timer = setInterval(checkDue, 15_000);
    function onVisible() {
      if (document.visibilityState === "visible") checkDue();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [hydrated, data.reminders, profile, settings, prayerSettings, upsertItem, notify]);

  const active = pending[0];
  function dismiss(read = false) {
    if (read) {
      const item = data.notifications.find(n => n.id === active.notificationId);
      if (item && !item.readAt) void upsertItem("notifications", { ...item, readAt: new Date().toISOString() });
    }
    setPending(items => items.slice(1));
  }
  function snooze() {
    const reminder = data.reminders.find(r => r.id === active.reminder.id);
    if (reminder?.enabled) {
      const snoozedUntil = new Date(Date.now() + snoozeMinutes * 60000).toISOString();
      void upsertItem("reminders", { ...reminder, snoozedUntil });
      notify(`تم تأجيل التذكير ${snoozeMinutes} د.`);
    }
    dismiss(true);
  }

  function logWater() {
    const now = new Date().toISOString();
    void upsertItem("waterEntries", {
      id: uid(), userId: profile.id, entryDate: toISODate(new Date(), profile.timezone),
      amountMl: preferences.waterServingMl, dailyTargetMl: preferences.waterTargetMl,
      createdAt: now, updatedAt: now,
    });
    dismiss(true);
    notify(`بالعافية! تم تسجيل ${preferences.waterServingMl} مل ماء.`);
  }

  return active ? (
        <div key={active.notificationId}
          className="fixed top-[calc(env(safe-area-inset-top)+10px)] inset-x-0 mx-auto z-50 w-full max-w-[440px] px-3 no-print animate-bloom" role="alert">
          <div className="diary-reminder rounded-3xl p-4 space-y-3">
            <div className="flex items-start gap-3">
              <ReminderIcon kind={active.reminder.kind} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-primary">تذكير · <bdi>{active.hhmm}</bdi> {active.slotLabel} {pending.length > 1 && `(+${pending.length - 1})`}</p>
                <p className="text-base font-bold break-words line-clamp-2">{active.reminder.title}</p>
                <p className="text-sm text-muted break-words line-clamp-3">{active.reminder.message}</p>
              </div>
              <button type="button" onClick={() => dismiss()} aria-label="إغلاق" className="size-11 -mt-2 -me-2 grid place-items-center text-muted"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              {active.reminder.kind === "water" ? (
                <button type="button" onClick={logWater} className="min-h-11 rounded-2xl bg-primary text-primary-text">
                  شربت {preferences.waterServingMl} مل
                </button>
              ) : (
                <Link href={active.reminder.linkPath || "/reminders"} onClick={() => dismiss(true)}
                  className="min-h-11 grid place-items-center rounded-2xl bg-primary text-primary-text">فتح الآن</Link>
              )}
              <button type="button" onClick={snooze} className="min-h-11 flex items-center justify-center gap-1 rounded-2xl bg-surface-alt">
                <Clock size={15} />غفوة {snoozeMinutes} د
              </button>
            </div>
          </div>
        </div>
  ) : null;
}
