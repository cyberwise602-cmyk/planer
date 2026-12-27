"use client";
import { AndroidSettings } from "@/components/layout/DeviceDiary";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { Bell, Check, CheckCheck, ChevronLeft, Clock, Moon, Smartphone } from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui/Primitives";
import { Sticker } from "@/components/ui/DiaryArt";
import { useApp } from "@/context/AppContext";
import { getLocalHHMM } from "@/lib/domain/reminders";
import { addDays, toISODate } from "@/lib/domain/dates";
import type { ReminderKind, SmartReminder } from "@/types/models";
import { makeAlert, notificationPermission, playGentleChime, showDeviceAlert } from "./alerts";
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
      const delivered = await showDeviceAlert(alert, enabled, false);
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
  async function toggleDevice() {
    if (enabled) return save({ enabled: false });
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
          {" "}اتركي التطبيق مفتوحًا، فقد تتأخر التنبيهات في الخلفية وتتوقف عند إغلاقه.
        </p>
        <TestAlert />
      </section>}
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
  const { profile, data, upsertItem } = useApp();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { notifications } = data;
  const unread = notifications.filter(n => !n.readAt);
  const today = toISODate(new Date(), profile.timezone);
  const yesterday = addDays(today, -1);
  const items = (unreadOnly ? unread : [...notifications]).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  function markRead(item: typeof notifications[number]) {
    if (!item.readAt) return upsertItem("notifications", { ...item, readAt: new Date().toISOString() });
  }
  return (
    <section className="space-y-3">
      {notifications.length > 0 && <div className="spread text-xs font-bold">
        <button className="min-h-11 px-3 rounded-full bg-surface-alt aria-pressed:bg-primary aria-pressed:text-primary-text"
          aria-pressed={unreadOnly} onClick={() => setUnreadOnly(!unreadOnly)}>غير المقروءة ({unread.length})</button>
        <button className="inline-flex gap-1 items-center min-h-11 text-primary disabled:opacity-50" disabled={!unread.length}
          onClick={async () => { for (const n of unread) await markRead(n); }}><CheckCheck size={16}/>قراءة الكل</button>
      </div>}
      {!items.length ? <div className="text-center py-10 space-y-2">
        <Sticker name="letter" className="size-20 mx-auto"/>
        <h2 className="font-editorial font-bold text-xl">{unreadOnly ? "قرأتِ كل الإشعارات" : "لا إشعارات بعد"}</h2>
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
                  <time className="text-[11px] text-muted" dateTime={n.createdAt}>{iso === today ? "اليوم" : iso === yesterday ? "أمس" : iso} · <bdi>{getLocalHHMM(date, profile.timezone)}</bdi></time>
                </div>
              </Link>
              {n.readAt ? <ChevronLeft size={15} className="text-muted ltr:rotate-180" /> :
                <button aria-label={`تحديد ${n.title} كمقروء`} className="size-11 rounded-full bg-surface text-primary grid place-items-center" onClick={() => markRead(n)}><Check size={17}/></button>}
            </div>
          );
        })}
      </div>}
    </section>
  );
}
