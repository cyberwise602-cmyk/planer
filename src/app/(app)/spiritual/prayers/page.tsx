"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BellRing, Check, Clock, MapPin, Sparkles, Sunrise } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AutomaticAlert } from "@/components/reminders/AutomaticAlert";
import { Card, Field, Input, SectionHeader, Select } from "@/components/ui/Primitives";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { CITIES, calculatePrayerTimes, getNextPrayerInfo } from "@/lib/domain/prayer";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import type { PrayerKey, PrayerStatus } from "@/types/models";

const PRAYERS: { key: PrayerKey; label: string; isFard: boolean; fardKey?: "fajr" | "dhuhr" | "asr" | "maghrib" | "isha" }[] = [
  { key: "fajr", label: "الفجر", isFard: true, fardKey: "fajr" },
  { key: "dhuhr", label: "الظهر", isFard: true, fardKey: "dhuhr" },
  { key: "asr", label: "العصر", isFard: true, fardKey: "asr" },
  { key: "maghrib", label: "المغرب", isFard: true, fardKey: "maghrib" },
  { key: "isha", label: "العشاء", isFard: true, fardKey: "isha" },
  { key: "sunnah_fajr", label: "سنة الفجر", isFard: false },
  { key: "duha", label: "الضحى", isFard: false },
  { key: "witr", label: "الوتر", isFard: false },
  { key: "qiyam", label: "قيام الليل", isFard: false },
];

export default function PrayersPage() {
  const { profile, preferences, data, updateProfile, updatePreferences, upsertItem, notify } = useApp();
  const [selectedDate, setDate] = useState("");
  const [now, setNow] = useState(() => new Date());
  const date = selectedDate || toISODate(now, profile.timezone);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const times = useMemo(() => {
    try {
      return calculatePrayerTimes(date, profile.latitude, profile.longitude, profile.timezone, preferences.prayerSettings);
    } catch {
      return null;
    }
  }, [date, profile.latitude, profile.longitude, profile.timezone, preferences.prayerSettings]);

  const nextPrayer = useMemo(() => {
    if (!times) return null;
    return getNextPrayerInfo(times, now, profile.timezone);
  }, [times, now, profile.timezone]);

  const earlyReminder = data.reminders.find(r => r.kind === "prayer" && r.scheduleType === "prayer"
    && r.prayerOffsetMinutes === -10 && r.title === "مُذكّر مواقيت الصلاة");
  const prayerReminderOn = earlyReminder?.enabled;

  async function toggleQuickPrayerReminder() {
    const existing = earlyReminder;
    if (existing) {
      await upsertItem("reminders", { ...existing, enabled: !existing.enabled });
      notify(existing.enabled ? "تم إيقاف التذكير المبكر." : "تم تفعيل التذكير المبكر.");
      return;
    }
    const nowIso = new Date().toISOString();
    await upsertItem("reminders", {
      id: uid(),
      userId: profile.id,
      kind: "prayer",
      title: "مُذكّر مواقيت الصلاة",
      message: "اقترب وقت الصلاة — تهيّأ بهدوء.",
      enabled: true,
      scheduleType: "prayer",
      prayers: ["fajr", "dhuhr", "asr", "maghrib", "isha"],
      prayerOffsetMinutes: -10,
      daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
      soundEnabled: true,
      accentColor: "#1E4D40",
      linkPath: "/spiritual/prayers",
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    notify("تم تفعيل مُذكّر الصلوات الخمس قبل الأذان بـ 10 دقائق.");
  }

  async function setStatus(prayerKey: PrayerKey, status: PrayerStatus) {
    const nowIso = new Date().toISOString();
    await upsertItem("prayerEntries", {
      id: `prayer-${date}-${prayerKey}`,
      userId: profile.id,
      entryDate: date,
      prayerKey,
      status,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  const cityLabel = CITIES.find(c => c.nameEn === profile.city)?.nameAr ?? profile.city;

  return (
    <div className="space-y-5 pb-8">
      <div className="flex items-center justify-between gap-2">
        <Link href="/spiritual" className="text-xs text-muted hover:text-ink">
          ← المخطط الروحي
        </Link>
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-auto min-h-[36px] text-xs"
        />
      </div>

      {/* Next prayer and live countdown */}
      {times ? (
        <section
          className="rounded-3xl bg-primary text-primary-text p-5 space-y-4 shadow-md"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-primary-text font-semibold">
                <MapPin className="h-3.5 w-3.5" />
                <span>{cityLabel}</span>
              </div>
              {nextPrayer ? (
                <>
                  <p className="text-xs opacity-85">الصلاة القادمة</p>
                  <div className="flex items-baseline gap-2">
                    <h1 className="font-editorial text-3xl font-bold leading-none">
                      {nextPrayer.labelAr}
                    </h1>
                    <span className="font-editorial text-xl font-bold text-primary-text tabular-nums">
                      {nextPrayer.time}
                    </span>
                  </div>
                  <p className="inline-flex items-center gap-1 rounded-full bg-primary-text/14 px-2.5 py-0.5 text-[11px] font-semibold">
                    <Clock className="h-3 w-3" />
                    <span>{nextPrayer.countdownAr}</span>
                  </p>
                </>
              ) : null}
            </div>
            <StoryIllustration
              name="prayer-mosque"
              alt="مواقيت الصلاة"
              size="md"
              className="h-20 w-20 rounded-2xl shadow-sm animate-float"
              priority
            />
          </div>

          {/* 5 Prayers Bar with Next Highlighted */}
          <div className="grid grid-cols-5 gap-1.5 text-center pt-1">
            {(
              [
                ["fajr", "الفجر", times.fajr],
                ["dhuhr", "الظهر", times.dhuhr],
                ["asr", "العصر", times.asr],
                ["maghrib", "المغرب", times.maghrib],
                ["isha", "العشاء", times.isha],
              ] as const
            ).map(([key, label, t]) => {
              const isNext = nextPrayer?.key === key;
              return (
                <div
                  key={key}
                  className={`rounded-2xl py-2 px-1 transition-colors ${
                    isNext ? "bg-primary-text/15 ring-1 ring-primary-text/60" : "bg-primary-text/6"
                  }`}
                >
                  <p className={`text-[10px] ${isNext ? "text-primary-text font-bold" : "opacity-80"}`}>
                    {label}
                  </p>
                  <p className="font-editorial text-[15px] font-bold tabular-nums mt-0.5">{t}</p>
                </div>
              );
            })}
          </div>

          {/* Sunrise + Quick Adhan Reminder */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-primary-text/15 text-xs">
            <span className="inline-flex items-center gap-1.5 opacity-90">
              <Sunrise className="h-4 w-4 text-primary-text" />
              <span>الشروق {times.sunrise}</span>
            </span>
            <button
              type="button"
              onClick={toggleQuickPrayerReminder}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                prayerReminderOn ? "bg-primary-text text-primary" : "bg-primary-text/15 text-primary-text hover:bg-primary-text/25"
              }`}
            >
              <BellRing className="h-3.5 w-3.5" />
              <span>{prayerReminderOn ? "قبل الصلاة بـ 10 د ✓" : "تذكير قبلها بـ 10 د"}</span>
            </button>
          </div>
        </section>
      ) : null}

      <Card className="space-y-3">
        <AutomaticAlert kind="prayers" />
        <div className="flex items-center justify-between">
          <SectionHeader title="موقع الأذان" withDot />
          {typeof window !== "undefined" && !window.My2027Android && <button
            type="button"
            onClick={() => {
              navigator.geolocation?.getCurrentPosition(
                (pos) => {
                  updateProfile({
                    latitude: Number(pos.coords.latitude.toFixed(4)),
                    longitude: Number(pos.coords.longitude.toFixed(4)),
                    city: "موقعي الحالي",
                  });
                  notify("تم تحديث الإحداثيات.");
                },
                () => notify("لم يُمنح إذن الموقع.", "warning")
              );
            }}
            className="text-[11px] font-semibold text-primary inline-flex items-center gap-1 cursor-pointer"
          >
            <MapPin className="h-3.5 w-3.5" />
            تحديد موقعي
          </button>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="الولاية أو المدينة">
            <Select
              value={cityLabel}
              onChange={(e) => {
                const c = CITIES.find((x) => x.nameAr === e.target.value);
                if (c)
                  updateProfile({
                    city: c.nameAr,
                    country: c.country,
                    latitude: c.lat,
                    longitude: c.lon,
                    timezone: c.timezone,
                  });
              }}
            >
              {!CITIES.some(c => c.nameAr === cityLabel) && <option value={cityLabel}>{cityLabel}</option>}
              {["DZ", "other"].map(group => (
                <optgroup key={group} label={group === "DZ" ? "ولايات الجزائر" : "مدن أخرى"}>
                  {CITIES.filter(c => (c.country === "DZ") === (group === "DZ")).map(c => (
                    <option key={c.nameEn} value={c.nameAr}>{c.nameAr}</option>
                  ))}
                </optgroup>
              ))}
            </Select>
          </Field>
          <Field label="طريقة الحساب">
            <Select
              value={preferences.prayerSettings.method}
              onChange={(e) =>
                updatePreferences({
                  prayerSettings: {
                    ...preferences.prayerSettings,
                    method: e.target.value as typeof preferences.prayerSettings.method,
                  },
                })
              }
            >
              <option value="MuslimWorldLeague">الرابطة العالمية</option>
              <option value="Egyptian">الهيئة المصرية</option>
              <option value="UmmAlQura">أم القرى</option>
              <option value="Morocco">المغرب</option>
              <option value="Tunisia">تونس</option>
            </Select>
          </Field>
        </div>
        <p className="text-xs text-muted leading-5">تُحسب المواقيت حسب مركز الولاية وقد تختلف قليلًا في بلديتكِ. يُحدّث الاختيار موقع المفكّرة وتوقيتها.</p>
      </Card>

      {/* Direct shortcut to After-Prayer Adhkar */}
      <Link
        href="/spiritual/adhkar"
        className="alive-card flex items-center justify-between gap-3 bg-surface-alt"
      >
        <div className="flex items-center gap-3 min-w-0">
          <StoryIllustration name="adhkar-beads" alt="أذكار بعد الصلاة" size="sm" className="h-12 w-12 rounded-xl" />
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-primary">أذكار ما بعد الصلاة والصباح والمساء</p>
            <p className="text-[11px] text-ink/75 truncate">أكثر من 35 ذكرًا صحيحًا موثّقًا بعدّاد هادئ</p>
          </div>
        </div>
        <Sparkles className="h-4 w-4 shrink-0 text-primary" />
      </Link>

      {/* Peaceful Open List */}
      <section className="space-y-2">
        <SectionHeader title="تسجيل صلوات اليوم (خاص بك)" withDot />
        <p className="text-[11px] text-muted pb-1">مساحة هادئة وخاصة — الأيام المعذورة لا تُعد إخفاقًا أبدًا.</p>
        <div className="rounded-3xl bg-surface border border-ink/8 divide-y divide-ink/7 px-3.5">
          {PRAYERS.map((p) => {
            const st: PrayerStatus =
              data.prayerEntries.find((e) => e.entryDate === date && e.prayerKey === p.key)?.status || "not_recorded";
            const clockStr = p.fardKey && times ? times[p.fardKey] : null;
            return (
              <div key={p.key} className="flex items-center justify-between py-3 gap-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStatus(p.key, st === "completed" ? "not_recorded" : "completed")}
                    className={`flex h-6 w-6 items-center justify-center rounded-full border-[1.5px] cursor-pointer transition-all ${
                      st === "completed" ? "border-primary bg-primary text-primary-text" : "border-ink/25"
                    }`}
                  >
                    {st === "completed" ? <Check className="h-3.5 w-3.5" /> : null}
                  </button>
                  <div>
                    <span className={`text-sm ${p.isFard ? "font-bold text-ink" : "text-ink/85"}`}>
                      {p.label}
                    </span>
                    {clockStr ? (
                      <span className="ms-2 text-xs text-muted tabular-nums">{clockStr}</span>
                    ) : null}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStatus(p.key, st === "excused" ? "not_recorded" : "excused")}
                  className={`rounded-full px-2.5 py-1 text-[11px] cursor-pointer ${
                    st === "excused" ? "bg-surface-alt text-primary font-semibold" : "text-muted hover:text-ink"
                  }`}
                >
                  {st === "excused" ? "معذور/ة" : "عذر"}
                </button>
              </div>
            );
          })}
        </div>
      </section>


    </div>
  );
}
