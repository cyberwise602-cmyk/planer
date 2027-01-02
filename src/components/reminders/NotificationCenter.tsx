"use client";
import { AndroidSettings } from "@/components/layout/DeviceDiary";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { Trash2, CalendarDays, EyeOff, History, Search, Bell, Check, CheckCheck, Clock, Moon, Smartphone } from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui/Primitives";
import { Sticker } from "@/components/ui/DiaryArt";
import { useApp } from "@/context/AppContext";
import { getLocalHHMM } from "@/lib/domain/reminders";
import { addDays, toISODate } from "@/lib/domain/dates";
import type { ReminderKind, SmartReminder } from "@/types/models";
import { devicePreview, makeAlert, notificationPermission, playGentleChime, showDeviceAlert } from "./alerts";
import { disablePush, enablePush, usePushStatus } from "./background";
import { ReminderIcon } from "./ReminderIcon";

export function Switch({ label, on, change, disabled }: { label: string; on: boolean; change: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-label={label} aria-checked={on} disabled={disabled} onClick={change}
      className="shrink-0 grid place-items-center size-11 disabled:opacity-50">
      <span className={`flex items-center rounded-full h-6 w-11 px-[3px] transition-colors ${on ? "bg-primary justify-end" : "bg-muted/40 justify-start"}`}>
        <span className="size-[18px] rounded-full bg-surface shadow-sm"/>
      </span>
    </button>
  );
}

export function TestAlert({ reminder }: { reminder?: SmartReminder }) {
  const { profile, preferences, upsertItem } = useApp();
  const [feedback, setFeedback] = useState("");
  useEffect(() => setFeedback(""), [reminder?.title, reminder?.message, reminder?.soundEnabled, preferences.notificationSettings.enabled]);
  const [busy, setBusy] = useState(false);
  async function preview() {
    setBusy(true);
    const enabled = preferences.notificationSettings.enabled;
    const alert = makeAlert(profile.id, reminder?.kind ?? "custom", `تجربة · ${reminder?.title || "تذكير من مفكّرتك"}`,
      reminder?.message || "هكذا سيظهر تذكيرك عند حلول الموعد.", reminder?.linkPath);
    if (reminder?.soundEnabled !== false) playGentleChime();
    try {
      const delivered = await showDeviceAlert(devicePreview(alert, preferences.notificationSettings.hidePreview), enabled, false);
      await upsertItem("notifications", alert);
      setFeedback(delivered ? "أُرسل إلى جهازك وسجل الإشعارات." : enabled ? "حُفظ في السجل. تعذّر عرض إشعار الجهاز." : "حُفظ في سجل التطبيق فقط.");
    } catch {
      setFeedback("تعذّر حفظ التجربة في السجل.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <Button className="w-full" variant="outline" disabled={busy} onClick={preview}><Bell size={16}/> تجربة الإشعار</Button>
      {feedback && <div role="status" className="rounded-2xl bg-surface-alt p-3 mt-2 break-words">
        <p className="text-sm font-bold">{reminder?.title || "تذكير من مفكّرتك"}</p>
        <p className="text-xs mt-1">{reminder?.message || "هكذا سيظهر تذكيرك عند حلول الموعد."}</p>
        <p className="text-xs text-muted mt-2">{feedback}</p>
      </div>}
    </div>
  );
}

export function useDevicePermission() {
  const [permission, setPermission] = useState<ReturnType<typeof notificationPermission>>("default");
  useEffect(() => {
    const refresh = () => setPermission(notificationPermission());
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return { permission, setPermission };
}

export function NotificationSettingsPanel({ permission, setPermission }: ReturnType<typeof useDevicePermission>) {
  const { preferences, updatePreferences, notify, profile } = useApp();
  const settings = preferences.notificationSettings;
  const save = (patch: Partial<typeof settings>) => updatePreferences({ notificationSettings: { ...settings, ...patch } });
  const enabled = settings.enabled && permission === "granted";
  const quiet = settings.quietEnabled !== false;
  const [busy, setBusy] = useState(false);
  const push = usePushStatus();
  const [publicKey, setPublicKey] = useState("");
  useEffect(() => {
    if (!enabled || !("PushManager" in window) || !("serviceWorker" in navigator)) return;
    fetch("/api/push", { cache: "no-store" }).then(async res => {
      if (res.ok) setPublicKey((await res.json()).publicKey);
    }).catch(() => {});
  }, [enabled]);

  async function togglePush() {
    setBusy(true);
    try {
      if (push === "off") await enablePush(publicKey);
      else await disablePush();
    } catch {
      notify("تعذّر تحديث اشتراك الجهاز. تحققي من الاتصال وصلاحية الإشعارات.", "warning");
    } finally { setBusy(false); }
  }
  async function toggleDevice() {
    if (enabled) {
      if (push !== "off") await togglePush();
      return save({ enabled: false });
    }
    setBusy(true);
    try {
      const result = permission === "granted" ? permission : await Notification.requestPermission();
      setPermission(result);
      await save({ enabled: result === "granted" });
      if (result !== "granted") notify("ستصلك التذكيرات داخل التطبيق فقط.", "info");
    } catch {
      notify("تعذّر طلب إذن الإشعارات على هذا الجهاز.", "warning");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 text-sm">
      {typeof window!=="undefined"&&window.My2027Android?.updateDiary?<AndroidSettings/>:<section className="rounded-3xl bg-surface border border-line p-4 space-y-3">
        <div className="spread">
          <h2 className="flex items-center gap-2 font-bold"><Smartphone size={18} className="text-primary" />إشعارات الجهاز</h2>
          <Switch label="إشعارات الجهاز" on={enabled} change={toggleDevice} disabled={busy || permission === "unsupported" || permission === "denied"}/>
        </div>
        <p className="text-xs text-muted leading-6">
          {permission === "denied" ? "السماح بالإشعارات محظور. فعّليه من إعدادات الموقع في المتصفح."
            : permission === "unsupported" ? "هذا المتصفح لا يدعم إشعارات الجهاز. ستظهر التذكيرات داخل التطبيق."
            : enabled ? "إشعارات الجهاز مفعّلة. قد تظهر الرسائل على شاشة القفل."
            : "تظهر التنبيهات داخل المفكّرة. فعّلي إشعارات الجهاز لتظهر أيضًا على هاتفك."}
          {push !== "ready" && " اتركي التطبيق مفتوحًا لتصل التنبيهات."}
        </p>
        {enabled && <div className="border-t border-line pt-2">
          <div className="spread">
            <b>التنبيه عند إغلاق التطبيق</b>
            <Switch label="التنبيه عند إغلاق التطبيق" on={push !== "off"} change={togglePush} disabled={busy || (!publicKey && push === "off")}/>
          </div>
          <p role="status" className="text-xs text-muted leading-5">
            {push === "error" ? "لم تتزامن المواعيد. ستُعاد المحاولة تلقائيًا، أو أوقفي الخيار وأعيدي تفعيله."
              : push === "syncing" ? "جارٍ حفظ المواعيد…"
              : !publicKey ? "تتطلب هذه الميزة دعم المتصفح وإعداد الإرسال على الخادم."
              : "يُرسل اشتراك الجهاز وأوقات الأسبوعين القادمين وخيار الصوت فقط إلى الخادم. يظهر إشعار عام دون تفاصيل. افتحي التطبيق دوريًا لتجديد المواعيد."}
          </p>
        </div>}
        <TestAlert />
      </section>}
      <section className="rounded-3xl bg-surface border border-line p-4 space-y-4">
        <h2 className="flex items-center gap-2 font-bold"><CalendarDays size={18} className="text-primary"/>تنبيهات تلقائية</h2>
        <Link className="spread min-h-11 font-bold" href="/spiritual/prayers">
          الأذان والولاية <span className="text-primary">{settings.categories?.prayers ? "مفعّل" : "إعداد"}</span>
        </Link>
        <Link className="spread min-h-11 font-bold" href="/health/water">
          التذكير الذكي بالماء <span className="text-primary">{settings.categories?.water ? "مفعّل" : "إعداد"}</span>
        </Link>
        <p className="text-xs leading-5 text-muted">للمهام غير المكتملة ومواعيد التقويم التي حدّدتِ لها وقتًا. تتبع التغييرات في جدولكِ تلقائيًا.</p>
        {(["tasks", "calendar"] as const).map(key => {
          const label = key === "tasks" ? "المهام" : "مواعيد التقويم";
          const lead = key === "tasks" ? "taskLeadMinutes" : "eventLeadMinutes";
          const on = !!settings.categories?.[key];
          return <div key={key} className="space-y-1">
            <div className="spread">
              <b>{label}</b>
              <Switch label={label} on={on} change={() => save({ categories: { ...settings.categories, [key]: !on } })}/>
            </div>
            {on && <Select aria-label={`توقيت تنبيه ${label}`} value={settings[lead] ?? (key === "tasks" ? 10 : 15)}
              onChange={e => save({ [lead]: Number(e.target.value) })}>
              {[0, 5, 10, 15, 30, 60, 120, 1440].map(m => <option key={m} value={m}>{m === 0 ? "في الموعد" : m === 1440 ? "قبل يوم" : `قبل الموعد بـ ${m} دقيقة`}</option>)}
            </Select>}
          </div>;
        })}
      </section>
      <section className="rounded-3xl bg-surface border border-line p-4 space-y-2">
        <div className="spread">
          <h2 className="flex items-center gap-2 font-bold"><EyeOff size={18} className="text-primary"/>إخفاء التفاصيل على الجهاز</h2>
          <Switch label="إخفاء التفاصيل على الجهاز" on={!!settings.hidePreview} change={() => save({ hidePreview: !settings.hidePreview })}/>
        </div>
        <div className="spread">
          <h2 className="flex items-center gap-2 font-bold"><History size={18} className="text-primary"/>استعادة التنبيهات الفائتة</h2>
          <Switch label="استعادة التنبيهات الفائتة" on={settings.catchUp !== false} change={() => save({ catchUp: settings.catchUp === false })}/>
        </div>
        <p className="text-xs leading-5 text-muted">عند العودة، تُضاف تنبيهات آخر ٢٤ ساعة التي فاتتكِ إلى السجل دون صوت.</p>
      </section>
      <section className="rounded-3xl bg-surface border border-line p-4 space-y-3">
        <div className="spread">
          <h2 className="flex items-center gap-2 font-bold"><Moon size={18} className="text-primary"/>ساعات الهدوء</h2>
          <Switch label="ساعات الهدوء" on={quiet} change={() => save({ quietEnabled: !quiet })} />
        </div>
        {quiet && <>
          <div className="grid grid-cols-2 gap-3">
            {(["quietStart", "quietEnd"] as const).map(k => (
              <Field key={k} label={k === "quietStart" ? "من" : "حتى"} className="min-w-0">
                <Input type="time" dir="ltr" className="min-w-0 text-base px-1" required value={settings[k]} onChange={e => {
                  if (e.target.value) void save({ [k]: e.target.value });
                }} />
              </Field>
            ))}
          </div>
          <p className="text-xs text-muted leading-6">{settings.quietStart === settings.quietEnd ? "اختاري وقتين مختلفين لتفعيل الهدوء." : "تتوقف التذكيرات في هذه الفترة باستثناء تذكيرات الصلاة."}</p>
        </>}
      </section>
      <section className="rounded-3xl bg-surface border border-line p-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-bold"><Clock size={18} className="text-primary"/>مدة الغفوة</h2>
        <Select aria-label="مدة الغفوة" className="w-auto" value={settings.snoozeMinutes ?? 10} onChange={e => save({ snoozeMinutes: Number(e.target.value) })}>
          {[5,10,15,30].map(m => <option key={m} value={m}>{m} {m <= 10 ? "دقائق" : "دقيقة"}</option>)}
        </Select>
      </section>
      <p className="text-center text-xs text-muted">التوقيت المعتمد · <bdi>{profile.timezone}</bdi></p>
    </div>
  );
}

export function NotificationInbox() {
  const { profile, data, upsertItem, replaceCollection, removeItem } = useApp();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const { notifications } = data;
  const unread = notifications.filter(n => !n.readAt);
  const today = toISODate(new Date(), profile.timezone);
  const yesterday = addDays(today, -1);
  const items = (unreadOnly ? unread : notifications)
    .filter(n => filter === "all" || (filter === "missed" ? n.missed : filter === "reminders" ? !["tasks","calendar"].includes(n.category) : n.category === filter))
    .filter(n => (n.title + " " + n.body).toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  function markRead(item: typeof notifications[number]) {
    if (!item.readAt) return upsertItem("notifications", { ...item, readAt: new Date().toISOString() });
  }
  return (
    <section className="space-y-3">
      {notifications.length > 0 && <>
        <div className="flex gap-2 items-center">
          <label className="relative flex-1 min-w-0">
            <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-muted"/>
            <Input type="search" aria-label="بحث في الإشعارات" placeholder="بحث في الإشعارات" className="ps-9" value={query} onChange={e => setQuery(e.target.value)}/>
          </label>
          <Select className="w-auto max-w-[40%]" aria-label="نوع الإشعارات" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">الكل</option><option value="missed">الفائتة</option><option value="reminders">التذكيرات</option><option value="tasks">المهام</option><option value="calendar">التقويم</option>
          </Select>
        </div>
        <div className="spread text-xs font-bold">
        <button className="min-h-11 px-3 rounded-full bg-surface-alt aria-pressed:bg-primary aria-pressed:text-primary-text"
          aria-pressed={unreadOnly} onClick={() => setUnreadOnly(!unreadOnly)}>غير المقروءة ({unread.length})</button>
        <button className="inline-flex gap-1 items-center min-h-11 text-primary disabled:opacity-50" disabled={!unread.length}
          onClick={() => replaceCollection("notifications", notifications.map(n => n.readAt ? n : { ...n, readAt: new Date().toISOString() }))}><CheckCheck size={16}/>قراءة الكل</button>
      </div></>}
      {!items.length ? <div className="text-center py-10 space-y-2">
        <Sticker name="letter" className="size-20 mx-auto"/>
        <h2 className="font-editorial font-bold text-xl">{query || filter !== "all" ? "لا توجد نتائج مطابقة" : unreadOnly ? "قرأتِ كل الإشعارات" : "لا إشعارات بعد"}</h2>
        <p className="text-sm text-muted">ستجدين هنا تذكيراتك عند حلول موعدها.</p>
      </div> : <div className="rounded-3xl bg-surface border border-line divide-y divide-line overflow-hidden">
        {items.map(n => {
          const date = new Date(n.createdAt);
          const iso = toISODate(date, profile.timezone);
          return (
            <div key={n.id} className={`flex gap-2 p-3 items-center ${n.readAt ? "" : "bg-primary/5"}`}>
              <Link href={n.linkPath || "/reminders"} onClick={() => markRead(n)} className="flex items-start gap-2.5 flex-1 min-w-0">
                <ReminderIcon kind={n.category as ReminderKind} className="size-10 bg-surface-alt"/>
                <div className="min-w-0 break-words">
                  <h3 className={`text-sm ${n.readAt ? "font-medium" : "font-bold"}`}>{n.title}</h3>
                  <p className="text-xs text-muted mt-1 leading-5">{n.body}</p>
                  {n.missed && <b className="text-primary text-xs me-2">فائت</b>}
                  <time className="text-[11px] text-muted" dateTime={n.createdAt}>{iso === today ? "اليوم" : iso === yesterday ? "أمس" : iso} · <bdi>{getLocalHHMM(date, profile.timezone)}</bdi></time>
                </div>
              </Link>
              {n.readAt ? <button aria-label={`حذف إشعار ${n.title}`} className="size-11 grid place-items-center text-muted" onClick={() => removeItem("notifications", n.id, true)}><Trash2 size={16}/></button> :
                <button aria-label={`تحديد ${n.title} كمقروء`} className="size-11 rounded-full bg-surface text-primary grid place-items-center" onClick={() => markRead(n)}><Check size={17}/></button>}
            </div>
          );
        })}
      </div>}
    </section>
  );
}
