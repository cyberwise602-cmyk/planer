"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlarmClock, BellRing, Volume2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Switch, useDevicePermission } from "./NotificationCenter";
import { playAdhan, playGentleChime, stopAdhan } from "./alerts";
import { useTimeline } from "./useTimeline";
import { toISODate } from "@/lib/domain/dates";

function NextDrink() {
  const { profile, data, preferences } = useApp();
  const [now, setNow] = useState(Date.now);
  const timeline = useTimeline(2);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  const today = toISODate(new Date(now), profile.timezone);
  const total = data.waterEntries.filter(e => e.entryDate === today).reduce((sum, e) => sum + e.amountMl, 0);
  const next = timeline.find(m => m.source === "water" && m.at > now);
  return <p className="text-xs text-primary font-bold" role="status">
    {total >= preferences.waterTargetMl ? "بلغتِ هدف اليوم، تتوقف التذكيرات حتى الغد."
      : next ? <>التنبيه القادم {next.date === today ? "اليوم" : "غدًا"} · <bdi>{next.hhmm}</bdi></>
      : "لا تنبيهات متاحة ضمن ساعات النشاط."}
  </p>;
}

export function AutomaticAlert({ kind }: { kind: "prayers" | "water" }) {
  const { preferences, updatePreferences, notify } = useApp();
  const settings = preferences.notificationSettings;
  const prayer = kind === "prayers";
  const on = !!settings.categories?.[kind];
  const label = prayer ? "الأذان بالصوت" : "تذكير ذكي بشرب الماء";
  const bridge = typeof window !== "undefined" ? window.My2027Android : undefined;
  const { permission, setPermission } = useDevicePermission();
  const [allowed, setAllowed] = useState(false);
  const [exact, setExact] = useState(false);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (!bridge) return;
    function refresh() {
      setAllowed(!!bridge?.alertsAllowed());
      setExact(!!bridge?.exactAllowed());
    }
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [bridge, on]);

  useEffect(() => {
    if (!preview) return;
    const timer = setTimeout(() => setPreview(false), 12000);
    return () => { clearTimeout(timer); stopAdhan(true); };
  }, [preview]);

  function toggle() {
    const stamp = on ? undefined : new Date().toISOString();
    if (prayer && on) { setPreview(false); stopAdhan(); }
    if (!on && bridge && !bridge.alertsAllowed()) bridge.enableAlerts();
    void updatePreferences({ notificationSettings: {
      ...settings,
      categories: { ...settings.categories, [kind]: !on },
      ...(prayer ? { adhanEnabledAt: stamp } : { waterEnabledAt: stamp, waterSnooze: undefined }),
    } });
  }

  function test() {
    if (!prayer) {
      if (bridge?.alertsAllowed()) bridge.testWater(!!settings.hidePreview);
      else playGentleChime();
      return;
    }
    if (preview) return setPreview(false);
    setPreview(true);
    void playAdhan(true).catch(() => {
      setPreview(false);
      notify("تعذّر تشغيل الأذان. تحقّقي من سماح المتصفح بالصوت.", "warning");
    });
  }

  async function enableWebAlerts() {
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === "granted") await updatePreferences({ notificationSettings: { ...settings, enabled: true } });
    } catch { notify("تعذّر طلب إذن الإشعارات.", "warning"); }
  }

  return <div className="space-y-2 text-xs leading-6">
    <div className="spread">
      <h2 className="flex items-center gap-2 font-bold text-sm"><BellRing size={17} className="text-primary"/>{label}</h2>
      <Switch label={label} on={on} change={toggle} />
    </div>
    <p className="text-muted">{prayer
      ? "يُرفع الأذان عند دخول وقت كل صلاة من الصلوات الخمس، حتى في ساعات الهدوء."
      : "بين 08:30 و21:30، تتغيّر المواعيد حسب آخر كوب والكمية المتبقية، مع مراعاة ساعات الهدوء."}</p>
    {on && !prayer && <NextDrink />}
    {on && (bridge ? <>
      {!allowed ? <button type="button" className="text-primary font-bold min-h-11" onClick={() => bridge.alertSettings(false)}>
        السماح بالإشعارات للعمل عند إغلاق التطبيق
      </button> : prayer && !exact ? <button type="button" className="text-primary font-bold min-h-11 flex gap-2 items-center" onClick={() => bridge.alertSettings(true)}>
        <AlarmClock size={16}/> السماح بالمنبّهات الدقيقة للأذان في الخلفية
      </button> : <p className="text-muted">تتجدّد مواعيد الأسبوعين القادمين عند فتح التطبيق.</p>}
    </> : <>
      <p className="text-muted">اتركي الصفحة مفتوحة واسمحي بتشغيل الصوت في المتصفح.</p>
      {permission === "denied" ? <p>الإشعارات محظورة في إعدادات الموقع.</p>
        : permission === "unsupported" ? <p>التنبيهات متاحة داخل التطبيق فقط.</p>
        : !settings.enabled || permission !== "granted"
          ? <button type="button" className="text-primary font-bold min-h-11" onClick={enableWebAlerts}>تفعيل إشعارات الجهاز</button>
          : <Link className="text-primary font-bold" href="/reminders?tab=settings">إعدادات إشعارات الجهاز</Link>}
    </>)}
    <button type="button" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-surface-alt text-primary font-bold px-4 min-h-11" onClick={test}>
      <Volume2 size={16}/>{preview ? "إيقاف التجربة" : prayer ? "تجربة الأذان" : "تجربة التنبيه الصوتي"}
    </button>
  </div>;
}
