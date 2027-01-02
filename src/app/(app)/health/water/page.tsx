"use client";

import React from "react";
import { Droplets, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input, PageHeader, ProgressBar } from "@/components/ui/Primitives";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { AutomaticAlert } from "@/components/reminders/AutomaticAlert";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

export default function WaterTrackerPage() {
  const { profile, preferences, data, updatePreferences, upsertItem, removeItem, notify } = useApp();
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  const todayIso = toISODate(now, profile.timezone);
  const todayEntries = data.waterEntries.filter((w) => w.entryDate === todayIso);
  const totalMl = todayEntries.reduce((s, w) => s + w.amountMl, 0);
  const target = Math.max(250, preferences.waterTargetMl);
  const serving = Math.max(50, preferences.waterServingMl);
  const glassesTarget = Math.min(16, Math.ceil(target / serving));
  const glassesFilled = Math.floor(totalMl / serving);

  async function addWater(ml: number) {
    const now = new Date().toISOString();
    await upsertItem("waterEntries", {
      id: uid(),
      userId: profile.id,
      entryDate: toISODate(new Date(now), profile.timezone),
      amountMl: ml,
      dailyTargetMl: target,
      createdAt: now,
      updatedAt: now,
    });
    notify(`+${ml} مل`);
  }

  return (
    <div className="space-y-4">
      <PageHeader title="متتبع الماء" subtitle="اختاري حجم الكوب وسجّلي ما شربتِه اليوم." backHref="/health" />

      <Card className="space-y-4 text-center">
        <div className="water-level">
          <StoryIllustration name="wellness-water" alt="كوب ماء منعش" size="md" className="size-24" priority />
          <p className="text-3xl font-bold text-primary tabular-nums">{(totalMl / 1000).toFixed(2)} لتر</p>
          <p className="text-xs text-muted mt-1">{totalMl} مل من أصل {target} مل</p>
        </div>
        <ProgressBar value={(totalMl / target) * 100} />

        <div className="grid grid-cols-4 gap-2 pt-2">
          {Array.from({ length: glassesTarget }, (_, i) => {
            const filled = i < glassesFilled;
            return (
              <button
                key={i}
                type="button"
                onClick={() => addWater(serving)}
                aria-label={`كوب ماء ${i + 1}`}
                className={`flex min-h-[56px] flex-col items-center justify-center rounded-2xl border transition-colors cursor-pointer ${
                  filled ? "border-primary bg-primary/18 text-primary" : "border-line bg-bg text-muted"
                }`}
              >
                <Droplets className={`h-5 w-5 ${filled ? "fill-current" : ""}`} />
                <span className="text-[10px] mt-0.5">{serving}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={() => addWater(serving)}><Plus className="h-4 w-4" />كوب ({serving} مل)</Button>
          <Button variant="secondary" onClick={() => addWater(500)}>+ قارورة 500 مل</Button>
        </div>
      </Card>

      <Card><AutomaticAlert kind="water" /></Card>

      <Card className="grid gap-3">
        <Field label="الهدف اليومي الشخصي (مل)">
          <Input type="number" min="250" step="50" value={preferences.waterTargetMl} onChange={(e) => updatePreferences({ waterTargetMl: Math.max(250, Number(e.target.value) || 2000) })} />
        </Field>
        <Field label="حجم الكوب الافتراضي (مل)">
          <Input type="number" min="50" step="50" value={preferences.waterServingMl} onChange={(e) => updatePreferences({ waterServingMl: Math.max(50, Number(e.target.value) || 250) })} />
        </Field>
      </Card>

      <Card className="space-y-2">
        <h2 className="text-sm font-bold text-ink">سجل اليوم</h2>
        {todayEntries.length === 0 ? (
          <p className="text-xs text-muted">لم تسجّلي أي كوب اليوم.</p>
        ) : (
          todayEntries.map((e) => (
            <div key={e.id} className="flex items-center justify-between rounded-xl bg-bg px-3 py-2 text-xs">
              <span>{e.amountMl} مل</span>
              <button type="button" onClick={() => removeItem("waterEntries", e.id)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
