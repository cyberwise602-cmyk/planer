"use client";

import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/context/AppContext";
import { reminderTimeline } from "@/lib/domain/reminder-timeline";
import { toISODate } from "@/lib/domain/dates";

export function useTimeline(days: number) {
  const { data, preferences, profile } = useApp();
  const [day, setDay] = useState(() => toISODate(new Date(), profile.timezone));
  useEffect(() => {
    const refresh = () => setDay(toISODate(new Date(), profile.timezone));
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [profile.timezone]);
  return useMemo(() => {
    const now = Date.now();
    return reminderTimeline(data, profile, preferences, now - 86400000, now + days * 86400000);
  }, [day, days, data.tasks, data.calendarEvents, data.reminders, data.waterEntries, profile, preferences.waterTargetMl, preferences.waterServingMl, preferences.notificationSettings, preferences.prayerSettings]);
}
