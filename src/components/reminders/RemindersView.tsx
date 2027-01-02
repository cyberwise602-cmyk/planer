"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BellRing, Check, ChevronLeft, Moon, Plus, Smartphone, VolumeX } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, PageHeader, Tabs } from "@/components/ui/Primitives";
import { Sticker } from "@/components/ui/DiaryArt";
import { formatMinutesUntilAr, getReminderSchedule, REMINDER_PRESETS, type NextOccurrence, type ReminderPreset } from "@/lib/domain/reminders";
import { addDays, diffDays, parseISODate, toISODate } from "@/lib/domain/dates";
import { getHijriDayInfo } from "@/lib/domain/hijri";
import { uid } from "@/lib/utils";
import type { SmartReminder } from "@/types/models";
import { useTimeline } from "./useTimeline";
import { Agenda } from "./Agenda";
import { ReminderEditor, weekdays } from "./ReminderEditor";
import { ReminderIcon, reminderKinds } from "./ReminderIcon";
import { NotificationInbox, NotificationSettingsPanel, Switch, useDevicePermission } from "./NotificationCenter";

type Tab = "reminders" | "inbox" | "settings";
type Preset = ReminderPreset & { daysOfWeek?: number[] };
const weekly: Preset[] = [
  {
    id: "kahf", kind: "adhkar", title: "سورة الكهف — الجمعة", message: "جمعة مباركة، خصّصي وقتًا لقراءة سورة الكهف.",
    scheduleType: "fixed_times", times: ["09:00"], daysOfWeek: [5], linkPath: "/spiritual/quran",
    subtitle: "كل جمعة · 09:00", accentColor: "var(--primary)",
  },
  {
    id: "fast", kind: "adhkar", title: "تذكير صيام الإثنين والخميس", message: "تذكير بنيّة صيام الغد والسحور.",
    scheduleType: "fixed_times", times: ["20:30"], daysOfWeek: [0, 3], linkPath: "/spiritual",
    subtitle: "الأحد والأربعاء · 20:30", accentColor: "var(--primary)",
  },
];

function describe(r: SmartReminder) {
  if (r.scheduleType === "once") return `مرة واحدة · ${r.onceDate} · ${r.times?.[0]}`;
  const days = r.daysOfWeek.length === 7 || !r.daysOfWeek.length ? "يوميًا"
    : r.daysOfWeek.length <= 2 ? r.daysOfWeek.map(d => weekdays[d]).join(" و") : `${r.daysOfWeek.length} أيام`;
  const offset = r.prayerOffsetMinutes ?? 0;
  const schedule = r.scheduleType === "interval" ? `كل ${r.intervalMinutes} د`
    : r.scheduleType === "prayer" ? (offset ? `${offset < 0 ? "قبل" : "بعد"} الأذان بـ ${Math.abs(offset)} د` : "عند الأذان")
    : r.times?.join(" · ");
  return `${days} · ${schedule}`;
}

function dayLabel(next: NextOccurrence, today: string) {
  if (next.daysAhead > 6) return addDays(today, next.daysAhead);
  if (!next.daysAhead) return "اليوم";
  if (next.isTomorrow) return "غدًا";
  return weekdays[(parseISODate(today).getDay() + next.daysAhead) % 7];
}

export function RemindersView({ initialTab = "reminders" }: { initialTab?: Tab }) {
  const { profile, preferences, data, upsertItem, notify } = useApp();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [now, setNow] = useState(() => new Date());
  const [editor, setEditor] = useState<SmartReminder | null>(null);
  const device = useDevicePermission();
  const settings = preferences.notificationSettings;
  const deviceOn = typeof window !== "undefined" && window.My2027Android
    ? window.My2027Android.alertsAllowed() && (preferences.backgroundReminders || settings.categories?.water || settings.categories?.prayers)
    : settings.enabled && device.permission === "granted";

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "settings") setTab("settings");
    const refresh = () => setNow(new Date());
    const timer = setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const today = toISODate(now, profile.timezone);
  const hijri = useMemo(() => getHijriDayInfo(today, profile.hijriOffsetDays), [today, profile.hijriOffsetDays]);
  const schedule = useMemo(() => getReminderSchedule(data.reminders, now, profile, preferences.prayerSettings, settings),
    [data.reminders, now, profile, preferences.prayerSettings, settings]);
  const timeline = useTimeline(7);
  const first = timeline.find(m => m.at > now.getTime());
  const upcoming = first ? {
    reminder: first.reminder,
    next: { hhmm: first.hhmm, label: first.slotLabel, minutesUntil: Math.ceil((first.at - now.getTime()) / 60000),
      daysAhead: diffDays(today, first.date), isTomorrow: first.date === addDays(today, 1) },
  } : schedule[0];
  const active = schedule.filter(({ reminder, next }) => reminder.enabled && (reminder.scheduleType !== "once" || next)).length;
  const unread = data.notifications.filter(n => !n.readAt).length;
  const existing = (p: Preset) => data.reminders.find(r => r.kind === p.kind && r.title === p.title);

  function create(preset?: Preset): SmartReminder {
    const timestamp = new Date().toISOString();
    return {
      id: uid(), userId: profile.id, createdAt: timestamp, updatedAt: timestamp,
      kind: preset?.kind ?? "custom", title: preset?.title ?? "", message: preset?.message ?? "",
      enabled: true, scheduleType: preset?.scheduleType ?? "fixed_times",
      intervalMinutes: preset?.intervalMinutes, activeStart: preset?.activeStart, activeEnd: preset?.activeEnd,
      prayers: preset?.prayers, prayerOffsetMinutes: preset?.prayerOffsetMinutes,
      times: preset ? preset.times : ["09:00"], daysOfWeek: preset?.daysOfWeek ?? [0,1,2,3,4,5,6],
      soundEnabled: true, accentColor: "var(--primary)", linkPath: preset?.linkPath ?? "/reminders",
    };
  }
  async function toggle(r: SmartReminder) {
    await upsertItem("reminders", { ...r, enabled: !r.enabled, snoozedUntil: undefined });
  }
  async function quick(preset: Preset) {
    const found = existing(preset);
    if (found) await toggle(found);
    else await upsertItem("reminders", create(preset));
    notify(found?.enabled ? "أُوقف التذكير." : `تم تفعيل «${preset.title}».`);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-5">
      <PageHeader title="تذكيراتي" action={
        <Button className="rounded-full px-3" aria-label="إضافة تذكير جديد" onClick={() => setEditor(create())}>
          <Plus size={18}/>إضافة
        </Button>
      }/>
      <Tabs className="justify-around gap-2" active={tab} onChange={key => setTab(key as Tab)}
        items={[
          { key: "reminders", label: "التذكيرات" },
          { key: "inbox", label: unread ? `الإشعارات (${unread > 99 ? "99+" : unread})` : "الإشعارات" },
          { key: "settings", label: "الإعدادات" },
        ]}/>
      {tab === "settings" && <NotificationSettingsPanel {...device}/>}
      {tab === "inbox" && <NotificationInbox/>}
      {tab === "reminders" && <div className="space-y-6">
        <section className="rounded-3xl overflow-hidden bg-surface border border-line">
          {upcoming?.next ? (
            <button onClick={() => first && first.source !== "reminders" ? window.location.assign(first.reminder.linkPath || "/reminders") : setEditor(upcoming.reminder)} className="w-full text-start flex items-center gap-3 p-4 sm:p-6 bg-surface-alt">
              <ReminderIcon kind={upcoming.reminder.kind} className="hidden min-[365px]:grid size-14 bg-surface"/>
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1.5 text-xs text-primary font-bold"><BellRing size={14}/>التذكير القادم</span>
                <h2 className="font-editorial text-xl font-bold leading-snug break-words line-clamp-2 mt-1">{upcoming.reminder.title}</h2>
                <p className="text-xs text-muted mt-1">{dayLabel(upcoming.next, today)} {upcoming.next.label && `· ${upcoming.next.label}`}</p>
              </div>
              <div className="shrink-0 text-center">
                <time dir="ltr" className="block text-primary text-[28px] font-bold tabular-nums leading-tight">{upcoming.next.hhmm}</time>
                <span className="text-xs text-muted">{formatMinutesUntilAr(upcoming.next.minutesUntil)}</span>
              </div>
            </button>
          ) : (
            <div className="flex items-center gap-3 px-4 py-5 bg-surface-alt">
              <Sticker name={active ? "moon" : "calendar"} className="size-[68px] sm:size-20"/>
              <div className="min-w-0">
                <h2 className="font-editorial text-xl font-bold">{active ? "لا موعد متاح" : "بماذا أذكّركِ؟"}</h2>
                <p className="text-xs text-muted leading-5 mt-1">{active ? "راجعي ساعات الهدوء أو عدّلي مواعيد التذكيرات." : "اختاري تذكيرًا سريعًا أو حدّدي موعدكِ الخاص."}</p>
                <button className="text-primary inline-flex gap-1 items-center font-bold text-xs min-h-10" onClick={() => active ? setTab("settings") : setEditor(create())}>
                  {active ? "إعدادات التنبيهات" : "إنشاء تذكير"}<ChevronLeft size={15} className="ltr:rotate-180"/>
                </button>
              </div>
            </div>
          )}
          <button onClick={() => setTab("settings")} className="flex w-full items-center gap-2 px-4 min-h-12 text-xs">
            <Smartphone size={16} className="text-primary"/>
            <span>{deviceOn ? "إشعارات الجهاز مفعّلة" : "تنبيهات داخل التطبيق"}</span>
            <span className="ms-auto text-primary font-bold">{deviceOn ? "إدارة" : "الإعدادات"}</span><ChevronLeft className="text-primary ltr:rotate-180" size={14}/>
          </button>
        </section>

        <Agenda timeline={timeline} today={today} now={now} edit={setEditor}/>

        {schedule.length > 0 && <section>
          <div className="spread mb-2">
            <h2 className="font-editorial font-bold text-xl">جدول التذكيرات</h2>
            <span className="text-xs text-muted">المفعّل {active} من {schedule.length}</span>
          </div>
          <div className="bg-surface border border-line rounded-3xl divide-y divide-line px-3">
            {schedule.map(({ reminder: r, next }) => (
              <div key={r.id} className="flex items-center gap-2">
                <button className="min-w-0 flex-1 text-start flex items-center gap-3 py-3" aria-label={`تعديل ${r.title}`} onClick={() => setEditor(r)}>
                  <ReminderIcon kind={r.kind} className="size-11 bg-surface-alt"/>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold truncate">{r.title}</h3>
                    <p className="text-xs mt-1 text-muted truncate">{describe(r)}</p>
                    <p className="text-xs mt-1 inline-flex gap-1 items-center text-primary font-semibold">
                      {!r.soundEnabled && <VolumeX size={13} aria-label="صامت"/>}
                      {!r.enabled ? "متوقّف" : next ? <>{dayLabel(next, today)} <bdi>{next.hhmm}</bdi> {next.label}</> : r.scheduleType === "once" ? "انتهى الموعد" : "راجعي التوقيت"}
                    </p>
                  </div>
                </button>
                {r.scheduleType === "once" && r.enabled && !next
                  ? <button className="text-xs font-bold text-primary min-h-11" onClick={() => setEditor(r)}>تعديل الموعد</button>
                  : <Switch label={r.title} on={r.enabled} change={() => toggle(r)}/>}
              </div>
            ))}
          </div>
        </section>}

        <section>
          <div className="spread mb-3">
            <h2 className="font-editorial text-xl font-bold">تفعيل سريع</h2>
            <span className="text-xs text-muted">بلمسة واحدة</span>
          </div>
          <div className="grid grid-cols-4 gap-x-1 gap-y-4 text-xs font-semibold">
            {REMINDER_PRESETS.map(p => {
              const on = !!existing(p)?.enabled;
              return (
                <button className="flex flex-col items-center gap-2" key={p.id} title={p.subtitle} aria-pressed={on} onClick={() => quick(p)}>
                  <span className={`relative rounded-full border-2 ${on ? "border-primary" : "border-line"}`}>
                    <ReminderIcon kind={p.kind} className={`size-14 sm:size-16 ${on ? "bg-surface-alt" : "bg-surface"}`}/>
                    {on && <span className="absolute -bottom-1 -end-1 bg-primary text-primary-text size-5 rounded-full grid place-items-center"><Check size={13}/></span>}
                  </span>
                  {reminderKinds[p.kind].label}
                </button>
              );
            })}
            <button className="flex flex-col items-center gap-2 text-primary" onClick={() => setEditor(create())}>
              <span className="size-[60px] sm:size-[68px] border border-dashed border-primary/60 grid place-items-center rounded-full bg-surface-alt"><Plus size={22}/></span>مخصّص
            </button>
          </div>
        </section>

        <section className="space-y-2">
          <div className="spread flex-wrap">
            <h2 className="font-editorial font-bold text-xl flex items-center gap-2"><Moon size={17} className="text-primary"/>سنن الأسبوع</h2>
            <span className="text-xs text-muted">{hijri.formattedAr}</span>
          </div>
          {hijri.occasionsAr.map(o => <p className="text-xs text-muted" key={o}>{o}</p>)}
          <div className="bg-surface rounded-3xl divide-y divide-line px-3 border border-line">
            {weekly.map(p => <div key={p.id} className="spread py-2">
              <div><h3 className="font-bold text-sm">{p.title}</h3><p className="text-xs text-muted mt-1">{existing(p) ? describe(existing(p)!) : p.subtitle}</p></div>
              <Switch label={p.title} on={!!existing(p)?.enabled} change={() => quick(p)}/>
            </div>)}
          </div>
        </section>
      </div>}
      <BottomSheet open={!!editor} onClose={() => setEditor(null)} contentClassName="p-0"
        title={editor && data.reminders.some(r => r.id === editor.id) ? "تعديل التذكير" : "تذكير جديد"}>
        {editor && <ReminderEditor initial={editor} close={() => { setEditor(null); setTab("reminders"); }}/>}
      </BottomSheet>
    </div>
  );
}
