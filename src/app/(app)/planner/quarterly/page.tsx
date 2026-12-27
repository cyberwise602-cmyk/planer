"use client";
import {useLabel} from "@/i18n/labels";
import { Decoration } from "@/components/planner/FolioPage";
import { usePlanDate } from "@/components/planner/PlanDate";

import React, { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input, PageHeader, Tabs, Textarea } from "@/components/ui/Primitives";
import type { PeriodPlan } from "@/types/models";

export default function QuarterlyPlannerPage() {
  const tr=useLabel();
  const { profile, data, upsertItem, notify } = useApp();
  const [date,setDate] = usePlanDate();
  const year = Number(date.slice(0,4));
  const quarter = Math.ceil(Number(date.slice(5,7))/3);
  const setQuarter = (q:number) => setDate(year+"-"+String(3*q-2).padStart(2,"0")+"-01");
  const periodKey = `${year}-Q${quarter}`;

  const existing = data.periodPlans.find((p) => p.planType === "quarterly" && p.periodKey === periodKey);
  const plan: PeriodPlan = existing ?? {
    id: `plan-q-${periodKey}`,
    userId: profile.id,
    planType: "quarterly",
    periodKey,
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
  const qGoals = data.goals.filter((g) => g.year === year && g.quarter === quarter);

  async function save(patch: Partial<PeriodPlan>) {
    await upsertItem("periodPlans", { ...plan, ...patch, updatedAt: new Date().toISOString() });
  }

  return (
    <div className="space-y-5">
      <PageHeader title="المخطط ربع السنوي" subtitle={`رتّبي أولويات كل ثلاثة أشهر من عام ${year}.`} />
      <Tabs
        items={[
          { key: "1", label: "الربع الأول" },
          { key: "2", label: "الربع الثاني" },
          { key: "3", label: "الربع الثالث" },
          { key: "4", label: "الربع الرابع" },
        ]}
        active={String(quarter)}
        onChange={(k) => setQuarter(Number(k) as 1 | 2 | 3 | 4)}
      />

      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-ink">أولويات {periodKey}</h2>
        <div className="flex gap-2">
          <Input value={priorityDraft} onChange={(e) => setPriorityDraft(e.target.value)} placeholder={tr("أضيفي أولوية…")} />
          <Button
            onClick={() => {
              if (!priorityDraft.trim()) return;
              save({ priorities: [...plan.priorities, priorityDraft.trim()] });
              setPriorityDraft("");
            }}
          >
            إضافة
          </Button>
        </div>
        <ul className="space-y-1.5 text-sm">
          {plan.priorities.map((p, i) => (
            <li key={`${p}-${i}`} className="flex items-center justify-between rounded-xl bg-bg px-3 py-2">
              <span>{p}</span>
              <button type="button" onClick={() => save({ priorities: plan.priorities.filter((_, idx) => idx !== i) })} className="text-xs text-danger cursor-pointer">حذف</button>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-4">
        <Card className="space-y-2.5">
          <h2 className="text-sm font-bold text-ink">{tr("أهداف الربع المرتبطة")}</h2>
          {qGoals.length === 0 ? (
            <p className="text-xs text-muted">اربط أي هدف بهذا الربع من صفحة الأهداف.</p>
          ) : (
            qGoals.map((g) => <div key={g.id} className="rounded-xl bg-surface-alt p-2.5 text-sm">{g.title}</div>)
          )}
        </Card>
        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-ink">{tr("الهدف المالي للربع")}</h2>
          <Field label={`المبلغ (${plan.currency})`}>
            <Input type="number" min="0" value={plan.budget} onChange={(e) => save({ budget: Number(e.target.value) || 0 })} />
          </Field>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-ink">{tr("مراجعة وتأمل الربع")}</h2>
        <Textarea value={plan.reflection} onChange={(e) => save({ reflection: e.target.value })} placeholder="ما الذي نجح؟ ما الذي يحتاج تعديلًا للربع القادم؟" className="min-h-[130px]" />
        <Button size="sm" onClick={() => notify("تم حفظ خطة الربع.")}>حفظ</Button>
      </Card>
      <Decoration id={"quarterly-"+periodKey}/>
    </div>
  );
}
