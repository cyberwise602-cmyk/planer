"use client";
import {useLabel} from "@/i18n/labels";
import { Decoration } from "@/components/planner/FolioPage";
import Link from "next/link";
import { PeriodTargets } from "@/components/planner/Schedule";
import { useFolio } from "@/components/planner/FolioPage";
import { occurrences, scenes, tints } from "@/lib/domain/planner";
import { diaryImage } from "@/components/ui/DiaryArt";
import { getHijriDayInfo } from "@/lib/domain/hijri";
import { usePlanDate } from "@/components/planner/PlanDate";

import React, { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/Primitives";
import { formatMonthName, getMonthDays, getWeekdayLabels, toISODate } from "@/lib/domain/dates";
import type { PeriodPlan } from "@/types/models";

export default function MonthlyPlannerPage() {
  const tr=useLabel();
  const { profile, data, upsertItem, notify } = useApp();
  const [date,setDate] = usePlanDate();
  const year = Number(date.slice(0,4));
  const month = Number(date.slice(5,7));
  const setMonth = (m:number) => setDate(year+"-"+String(m).padStart(2,"0")+"-01");
  const periodKey = `${year}-${String(month).padStart(2, "0")}`;

  const existing = data.periodPlans.find((p) => p.planType === "monthly" && p.periodKey === periodKey);
  const plan: PeriodPlan = existing ?? {
    id: `plan-m-${periodKey}`,
    userId: profile.id,
    planType: "monthly",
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

  const [intentionText, setIntentionText] = useState("");
  const days = getMonthDays(year, month, profile.firstDayOfWeek);
  const weekdays = getWeekdayLabels(profile.firstDayOfWeek, profile.preferredLanguage, true);
  const todayIso = toISODate(new Date(),profile.timezone);
  const [leaf,saveLeaf]=useFolio("monthly-"+periodKey);
  const tasks=data.tasks.filter(t=>!t.deletedAt&&t.status!=="archived"&&t.dueDate?.startsWith(periodKey));
  const done=tasks.filter(t=>t.status==="completed").length;
  const events=occurrences(data.calendarEvents,periodKey+"-01",periodKey+"-31");
  const spent=data.transactions.filter(t=>t.kind==="expense"&&t.currency===plan.currency&&t.txDate.startsWith(periodKey)).reduce((s,t)=>s+t.amount,0);
  const tint=leaf.tint||tints[month-1];

  async function save(patch: Partial<PeriodPlan>) {
    await upsertItem("periodPlans", { ...plan, ...patch, updatedAt: new Date().toISOString() });
  }

  return (
    <div className="space-y-5" style={{"--month-tint":tint} as React.CSSProperties}>
      <div key={month} className="month-divider page-turn"><img src={diaryImage(scenes[month-1])} alt=""/>
        <label>{tr("لون الشهر")}<input aria-label={tr("لون الشهر")} type="color" value={tint} onChange={e=>saveLeaf({tint:e.target.value})}/></label>
      </div>
      <PageHeader
        title={`${formatMonthName(month, profile.preferredLanguage)} ${year}`}
        subtitle="خطّة الشهر وميزانيته"
        action={
          <Select aria-label={tr("اختيار الشهر")} value={String(month)} onChange={(e) => setMonth(Number(e.target.value))} className="w-auto min-w-[140px]">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>{formatMonthName(m, profile.preferredLanguage)}</option>
            ))}
          </Select>
        }
      />

      <Card className="p-3 sm:p-4">
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted mb-2">
          {weekdays.map((d) => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((cell) => {
            const count = data.tasks.filter((t) => !t.deletedAt && t.dueDate === cell.date).length;
            const isToday = cell.date === todayIso;
            return (
              <Link href={"/planner/daily?date="+cell.date}
                key={cell.date}
                className={`min-h-[44px] rounded-xl border p-1 text-center text-xs ${
                  !cell.inMonth ? "opacity-35 border-transparent" : isToday ? "border-primary bg-primary/10 font-bold" : "border-line bg-bg"
                }`}
              >
                <div>{Number(cell.date.slice(8, 10))}</div>
                {count > 0 ? <div className="mt-0.5 text-[10px] text-primary font-semibold">•{count}</div> : null}
                {profile.showHijri&&<small className="block text-muted">{getHijriDayInfo(cell.date,profile.hijriOffsetDays).day} هـ</small>}
                {events.some(e=>e.startAt.startsWith(cell.date))&&<span className="text-primary">♥</span>}
              </Link>
            );
          })}
        </div>
      </Card>

      <PeriodTargets period={periodKey}/>
      <div className="folio-card space-y-2">
        <h2 className="font-bold">{tr("حصيلة الشهر")}</h2>
        <p>{done} من {tasks.length} مهام منجزة · {events.length} موعد</p>
        <progress className="w-full text-primary" value={done} max={Math.max(tasks.length,1)}/>
        <p className="text-sm">{plan.budget? (spent>plan.budget?"تجاوز الميزانية بـ ":"المتبقي من الميزانية ")+Math.abs(plan.budget-spent).toFixed(2)+" "+plan.currency:"حدّدي ميزانية لمقارنة المصروف بالمخطط."}</p>
      </div>
      <div className="grid gap-4">
        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-ink">نوايا الشهر</h2>
          <div className="flex gap-2">
            <Input value={intentionText} onChange={(e) => setIntentionText(e.target.value)} placeholder="اكتبي نيّتكِ لهذا الشهر…" />
            <Button
              onClick={() => {
                if (!intentionText.trim()) return;
                save({ intentions: [...plan.intentions, intentionText.trim()] });
                setIntentionText("");
              }}
            >
              إضافة
            </Button>
          </div>
          {plan.intentions.map((it, i) => (
            <div key={`${it}-${i}`} className="flex items-center justify-between rounded-xl bg-bg px-3 py-2 text-sm">
              <span>{it}</span>
              <button type="button" onClick={() => save({ intentions: plan.intentions.filter((_, idx) => idx !== i) })} className="text-xs text-danger cursor-pointer">حذف</button>
            </div>
          ))}
        </Card>

        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-ink">{tr("ميزانية الشهر")}</h2>
          <Field label={`المبلغ المخطط (${plan.currency})`}>
            <Input type="number" min="0" value={plan.budget} onChange={(e) => save({ budget: Number(e.target.value) || 0 })} />
          </Field>
          <p className="text-xs text-muted">
            المصروف المسجل: {data.transactions.filter((t) => t.kind === "expense" && t.currency === plan.currency && t.txDate.startsWith(periodKey)).reduce((s, t) => s + t.amount, 0)} {plan.currency}
          </p>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-ink">{tr("تأمل الشهر")}</h2>
        <Textarea value={plan.reflection} onChange={(e) => save({ reflection: e.target.value })} placeholder="دروس الشهر، أجمل اللحظات، وما تريد تحسينه..." className="min-h-[120px]" />
        <Button size="sm" onClick={() => notify("تم حفظ خطة الشهر.")}>حفظ</Button>
      </Card>
      <Decoration id={"monthly-"+periodKey}/>
    </div>
  );
}
