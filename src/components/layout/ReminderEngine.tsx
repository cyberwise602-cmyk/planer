"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Clock, VolumeX, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useBackgroundSchedule } from "@/components/reminders/background";
import { useDeviceDiary } from "./DeviceDiary";
import { useTimeline } from "@/components/reminders/useTimeline";
import { toISODate } from "@/lib/domain/dates";
import { pendingEntries, type TimelineEntry } from "@/lib/domain/reminder-timeline";
import { getLocalHHMM, isWithinQuietHours } from "@/lib/domain/reminders";
import { uid } from "@/lib/utils";
import { devicePreview, makeAlert, playAdhan, playGentleChime, showDeviceAlert, stopAdhan } from "@/components/reminders/alerts";
import { ReminderIcon } from "@/components/reminders/ReminderIcon";

export function ReminderEngine() {
  const { hydrated, profile, preferences, data, updatePreferences, upsertItem, replaceCollection, notify, activeAccessUser } = useApp();
  const [pending, setPending] = useState<TimelineEntry[]>([]);
  const timeline = useTimeline(14);
  useDeviceDiary(timeline);
  const settings = preferences.notificationSettings;
  const [nativePlaying, setNativePlaying] = useState(false);
  useEffect(() => {
    const bridge = window.My2027Android;
    const refresh = () => setNativePlaying(!!bridge?.adhanPlaying());
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = nativePlaying ? setInterval(refresh, 1000) : undefined;
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      clearInterval(timer);
    };
  }, [nativePlaying]);
  useEffect(() => () => stopAdhan(true), []);
  useEffect(() => {
    setPending(items => items.filter(item => (item.source !== "water" && item.source !== "adhan") ||
      timeline.some(slot => slot.id === item.id)));
  }, [timeline]);
  const background = useBackgroundSchedule(timeline, settings.enabled);
  const snoozeMinutes = settings.snoozeMinutes ?? 10;
  const cursorKey = "my2027_checked_" + activeAccessUser?.userId;
  const cursor = useRef(0);
  const handled = useRef(new Set<string>());

  useEffect(() => {
    if (!hydrated || !activeAccessUser) return;
    if (!cursor.current) {
      try { cursor.current = Number(localStorage.getItem(cursorKey)) || Date.now() - 60000; }
      catch { cursor.current = Date.now() - 60000; }
    }
    function checkDue() {
      const now = Date.now();
      const known = new Set([...handled.current, ...data.notifications.map(n => n.id)]);
      const matches = pendingEntries(timeline, now, cursor.current, settings.catchUp !== false, known);
      cursor.current = now;
      try { localStorage.setItem(cursorKey, String(now)); } catch {}
      if (!matches.length) return;
      for (const m of matches) handled.current.add(m.id);
      const fresh = matches.filter(m => now - m.at < 60000);
      const alerts = matches.map(m => {
        const r = m.reminder;
        const title = m.slotLabel ? `${r.title} — ${m.slotLabel}` : r.title;
        const stamp = new Date(m.at).toISOString();
        return {
          ...makeAlert(profile.id, m.source === "reminders" || m.source === "adhan" ? r.kind : m.source, title, r.message, r.linkPath),
          id: m.id, scheduledFor: stamp, createdAt: stamp, missed: now - m.at >= 60000,
          reminderId: m.source === "reminders" ? r.id : undefined,
        };
      });
      void replaceCollection("notifications", [...alerts.reverse(), ...data.notifications])
        .catch(() => notify("تعذّر حفظ التذكير في سجل الإشعارات.", "warning"));
      if (matches.length > fresh.length) notify(`أُضيفت التذكيرات الفائتة إلى الإشعارات (${matches.length - fresh.length}).`, "info");
      if (!fresh.length) return;
      const call = fresh.find(m => m.source === "adhan");
      setPending(prev => call ? [call, ...prev.filter(m => m.source !== "adhan"), ...fresh.filter(m => m !== call)]
        : [...prev, ...fresh]);
      const foreground = document.visibilityState === "visible";
      const bridge = window.My2027Android;
      const native = bridge?.alertsAllowed();
      if (call) stopAdhan(true);
      if (native && (call || fresh.some(m => m.source === "water"))) bridge?.checkAlerts();
      if (call && !native && (foreground || !bridge)) {
        void playAdhan().catch(() => notify("تعذّر تشغيل الأذان. اسمحي بتشغيل الصوت في المتصفح.", "warning"));
      } else if (!call && foreground && fresh.some(m => m.reminder.soundEnabled && !(native && m.source === "water"))) {
        playGentleChime();
      }
      if (background || bridge) return;
      for (const m of fresh) {
        const alert = alerts.find(n => n.id === m.id)!;
        void showDeviceAlert(devicePreview(alert, settings.hidePreview), settings.enabled, !foreground && !call && m.reminder.soundEnabled);
      }
    }
    checkDue();
    const next = timeline.find(m => m.at > Date.now());
    const wake = next && setTimeout(checkDue, Math.max(0, next.at - Date.now()));
    const timer = setInterval(checkDue, 10000);
    document.addEventListener("visibilitychange", checkDue);
    return () => {
      clearInterval(timer);
      clearTimeout(wake);
      document.removeEventListener("visibilitychange", checkDue);
    };
  }, [hydrated, activeAccessUser, cursorKey, background, timeline, data.notifications, profile.id, settings, replaceCollection, notify]);

  const active = pending[0];
  function dismiss(read = false) {
    if (active.source === "adhan") {
      stopAdhan();
      setNativePlaying(false);
    }
    if (read) {
      const item = data.notifications.find(n => n.id === active.id);
      if (item && !item.readAt) void upsertItem("notifications", { ...item, readAt: new Date().toISOString() });
    }
    setPending(items => items.slice(1));
  }
  function snooze() {
    const reminder = active.source === "reminders" ? data.reminders.find(r => r.id === active.reminder.id) : active.reminder;
    if (reminder?.enabled) {
      const date = new Date(Date.now() + snoozeMinutes * 60000);
      const time = getLocalHHMM(date, profile.timezone);
      if (reminder.kind !== "prayer" && settings.quietEnabled !== false && isWithinQuietHours(time, settings.quietStart, settings.quietEnd)) {
        notify("ينتهي وقت الغفوة ضمن ساعات الهدوء. اختاري مدة أخرى من الإعدادات.", "warning");
        return;
      }
      if (active.source === "water") {
        void updatePreferences({ notificationSettings: { ...settings, waterSnooze: { from: new Date().toISOString(), until: date.toISOString() } } });
      } else {
        const record = active.source === "reminders" ? reminder : {
          ...reminder, id: uid(), onceDate: toISODate(date, profile.timezone), times: [time],
        };
        void upsertItem("reminders", { ...record, snoozedUntil: date.toISOString() });
      }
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

  if (nativePlaying && active?.source !== "adhan") {
    return <button type="button" className="fixed top-4 inset-x-0 mx-auto z-50 w-fit min-h-12 px-5 rounded-full bg-primary text-primary-text"
      onClick={() => { stopAdhan(); setNativePlaying(false); }}>إيقاف الأذان</button>;
  }
  return active ? (
        <div key={active.id}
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
              {active.source === "adhan" ? (
                <button type="button" onClick={() => dismiss(true)} className="min-h-11 flex items-center justify-center gap-1 rounded-2xl bg-surface-alt">
                  <VolumeX size={16}/> إيقاف الأذان
                </button>
              ) : <button type="button" onClick={snooze} className="min-h-11 flex items-center justify-center gap-1 rounded-2xl bg-surface-alt">
                <Clock size={15} />غفوة {snoozeMinutes} د
              </button>}
            </div>
          </div>
        </div>
  ) : null;
}
