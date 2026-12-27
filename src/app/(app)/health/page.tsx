"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CalendarHeart, ChevronLeft } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, Input, ProgressBar } from "@/components/ui/Primitives";
import { diaryImage, Sticker } from "@/components/ui/DiaryArt";
import { getWeekStart, toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

export default function HealthDashboardPage() {
  const { profile, preferences, data, upsertItem, notify } = useApp();
  const todayIso = toISODate(new Date(), profile.timezone);
  const todayWater = data.waterEntries.filter((w) => w.entryDate === todayIso).reduce((s, w) => s + w.amountMl, 0);
  const lastSleep = data.sleepEntries[0];
  const weekStart = getWeekStart(todayIso, profile.firstDayOfWeek);
  const weekExerciseMin = data.exerciseEntries
    .filter(e => e.entryDate >= weekStart && e.entryDate <= todayIso)
    .reduce((s,e) => s + e.durationMinutes, 0);
  const target = Math.max(250, preferences.waterTargetMl);
  const activities = [
    { href: "/health/sleep", title: "نومي", art: "mask", value: lastSleep ? `${Math.floor(lastSleep.durationMinutes/60)} س ${lastSleep.durationMinutes%60} د` : "سجّلي نومك" },
    { href: "/health/exercise", title: "حركتي", art: "shoes", value: `${weekExerciseMin} د هذا الأسبوع` },
    { href: "/health/self-care", title: "عنايتي", art: "lotion", value: data.careRoutines.length ? `${data.careRoutines.filter(r=>r.completedDates.includes(todayIso)).length} من ${data.careRoutines.length} اليوم` : "أضيفي روتينًا" },
  ] as const;

  const [mealTitle, setMealTitle] = useState("");
  const [mealType, setMealType] = useState<"breakfast" | "lunch" | "dinner" | "snack">("lunch");

  return (
    <div className="space-y-4">
      <section className="wellness-view">
        <img src={diaryImage("terrace")} alt="" />
        <h1>صحّتي وعافيتي</h1>
      </section>
      <Link href="/health/water" className="drink-strip">
        <Sticker name="bottle" />
        <div>
          <div className="spread"><strong>ماء اليوم</strong><span>{todayWater} / {target} مل</span></div>
          <ProgressBar label="نسبة شرب الماء" value={todayWater * 100 / target} />
        </div>
        <ChevronLeft className="ltr:rotate-180" size={19}/>
      </Link>
      <nav className="health-tools" aria-label="متابعة صحّتي">
        {activities.map(a => <Link href={a.href} key={a.href}>
          <Sticker name={a.art}/><strong>{a.title}</strong><small>{a.value}</small>
        </Link>)}
      </nav>

      {preferences.enabledModules.cycle ? (
        <Link href="/health/cycle" className="planner-card p-4 flex items-center justify-between hover:border-primary">
          <div className="flex items-center gap-3">
            <CalendarHeart className="h-5 w-5 text-primary" />
            <span className="text-sm font-semibold">متتبع الدورة الشهرية (معزول وخاص)</span>
          </div>
          <span className="text-xs text-primary">فتح ←</span>
        </Link>
      ) : (
        <Card className="bg-surface-alt/60 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>تتبّع الدورة الشهرية اختياري.</span>
          <Link href="/health/cycle" className="font-semibold text-primary hover:underline">تفضيلات الدورة ←</Link>
        </Card>
      )}

      {/* Quick Meal Planner */}
      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-ink flex items-center gap-2"><Sticker name="bowl" className="size-11"/>مخطط الوجبات</h2>
        <div className="meal-fields">
          <select aria-label="نوع الوجبة" value={mealType} onChange={(e) => setMealType(e.target.value as typeof mealType)} className="min-h-[44px] rounded-2xl border border-line bg-surface px-3 text-sm">
            <option value="breakfast">إفطار</option>
            <option value="lunch">غداء</option>
            <option value="dinner">عشاء</option>
            <option value="snack">وجبة خفيفة</option>
          </select>
          <Input aria-label="اسم الوجبة" value={mealTitle} onChange={(e) => setMealTitle(e.target.value)} placeholder="اسم الوجبة أو الوصفة..." className="flex-1" />
          <Button
            onClick={async () => {
              if (!mealTitle.trim()) return;
              const now = new Date().toISOString();
              await upsertItem("mealPlans", {
                id: uid(),
                userId: profile.id,
                planDate: todayIso,
                mealType,
                title: mealTitle.trim(),
                ingredients: [],
                recipeNotes: "",
                isSavedRecipe: false,
                createdAt: now,
                updatedAt: now,
              });
              setMealTitle("");
              notify("تمت إضافة الوجبة.");
            }}
          >
            إضافة
          </Button>
        </div>
        <div className="space-y-1.5">
          {data.mealPlans.slice(0, 6).map((m) => (
            <div key={m.id} className="flex justify-between rounded-xl bg-bg px-3 py-2 text-xs">
              <span>{m.title}</span>
              <span className="text-muted">{m.planDate}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
