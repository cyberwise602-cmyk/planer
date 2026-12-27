"use client";
import {useLabel} from "@/i18n/labels";
import { Decoration } from "@/components/planner/FolioPage";
import { Schedule, PeriodTargets } from "@/components/planner/Schedule";
import { usePlanDate } from "@/components/planner/PlanDate";

import React, { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input, PageHeader, Textarea } from "@/components/ui/Primitives";
import { addDays, formatDateLocalized, getWeekDates, getWeekStart, toISODate } from "@/lib/domain/dates";
import type { PeriodPlan } from "@/types/models";

export default function WeeklyPlannerPage() {
  const tr=useLabel();
  const { profile, data, upsertItem, notify } = useApp();
  const [date,setWeekStart]=usePlanDate();
  const weekStart=getWeekStart(date,profile.firstDayOfWeek);
  const weekDates = getWeekDates(weekStart);

  const existing = data.periodPlans.find((p) => p.planType === "weekly" && p.periodKey === weekStart);
  const plan: PeriodPlan = existing ?? {
    id: `plan-w-${weekStart}`,
    userId: profile.id,
    planType: "weekly",
    periodKey: weekStart,
    priorities: [],
    intentions: [],
    timeBlocks: [],
    mealNotes: "",
    exerciseNotes: "",
    spiritualGoals: [],
    personalAppointment: "",
    budget: 0,
    currency: profile.preferredCurrency,
    reflection: "",
    dailyNote: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const [priorityDraft, setPriorityDraft] = useState("");
  async function save(patch: Partial<PeriodPlan>) {
    await upsertItem("periodPlans", { ...plan, ...patch, updatedAt: new Date().toISOString() });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="المخطط الأسبوعي"
        subtitle={`من ${weekStart} إلى ${weekDates[6]}`}
        action={
          <div className="flex gap-1.5">
            <Button size="sm" variant="outline" onClick={() => setWeekStart(addDays(date, -7))}>{tr("السابق")}</Button>
            <Button size="sm" variant="secondary" onClick={() => setWeekStart(toISODate(new Date(),profile.timezone))}>{tr("هذا الأسبوع")}</Button>
            <Button size="sm" variant="outline" onClick={() => setWeekStart(addDays(date, 7))}>التالي</Button>
          </div>
        }
      />

      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-ink">{tr("أولويات الأسبوع")}</h2>
        <div className="flex gap-2">
          <Input value={priorityDraft} onChange={(e) => setPriorityDraft(e.target.value)} placeholder={tr("أضيفي أولوية…")} />
          <Button onClick={() => { if (!priorityDraft.trim()) return; save({ priorities: [...plan.priorities, priorityDraft.trim()] }); setPriorityDraft(""); }}>إضافة</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {plan.priorities.map((p, i) => (
            <span key={`${p}-${i}`} className="inline-flex items-center gap-2 rounded-full bg-surface-alt px-3 py-1.5 text-xs font-medium">
              {p}
              <button type="button" onClick={() => save({ priorities: plan.priorities.filter((_, idx) => idx !== i) })} className="text-danger cursor-pointer">×</button>
            </span>
          ))}
        </div>
      </Card>

      <PeriodTargets period={weekStart}/>
      <Schedule date={date} week/>
      <div className="grid gap-4">
        <Card className="space-y-3">
          <Field label="خطة الوجبات للأسبوع">
            <Textarea value={plan.mealNotes} onChange={(e) => save({ mealNotes: e.target.value })} placeholder="أفكار الغداء والعشاء..." />
          </Field>
          <Field label="جدول الرياضة والحركة">
            <Textarea value={plan.exerciseNotes} onChange={(e) => save({ exerciseNotes: e.target.value })} placeholder="أيام المشي أو التمارين..." />
          </Field>
        </Card>
        <Card className="space-y-3">
          <Field label="موعد شخصي مع نفسي">
            <Input value={plan.personalAppointment} onChange={(e) => save({ personalAppointment: e.target.value })} placeholder="مثال: قراءة في مقهى هادئ يوم الجمعة" />
          </Field>
          <Field label={`سقف الصرف الأسبوعي (${plan.currency})`}>
            <Input type="number" min="0" value={plan.budget} onChange={(e) => save({ budget: Number(e.target.value) || 0 })} />
          </Field>
          <Field label="مراجعة وتأمل الأسبوع">
            <Textarea value={plan.reflection} onChange={(e) => save({ reflection: e.target.value })} />
          </Field>
          <Button size="sm" onClick={() => notify("تم حفظ المخطط الأسبوعي.")}>حفظ</Button>
        </Card>
      </div>
      <Decoration id={"weekly-"+weekStart}/>
    </div>
  );
}
