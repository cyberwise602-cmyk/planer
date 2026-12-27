"use client";
import {useLabel} from "@/i18n/labels";
import { Decoration } from "@/components/planner/FolioPage";
import { Schedule } from "@/components/planner/Schedule";
import { usePlanDate } from "@/components/planner/PlanDate";

import React, { useMemo, useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input, PageHeader, Tabs, Textarea } from "@/components/ui/Primitives";
import { formatDateLocalized, getHijriDate, toISODate } from "@/lib/domain/dates";
import { calculatePrayerTimes } from "@/lib/domain/prayer";
import { uid } from "@/lib/utils";
import type { PeriodPlan } from "@/types/models";

export default function DailyPlannerPage() {
  const tr=useLabel();
  const { profile, preferences, data, upsertItem, updatePreferences, notify } = useApp();
  const [date, setDate] = usePlanDate();
  const [layoutMode, setLayoutMode] = useState<"structured" | "minimal">(preferences.dailyLayout);
  const [blockTitle, setBlockTitle] = useState("");
  const [blockStart, setBlockStart] = useState("09:00");
  const [blockEnd, setBlockEnd] = useState("10:00");
  const [prayerAnchor, setPrayerAnchor] = useState("");
  const [newTask, setNewTask] = useState("");

  const existing = data.periodPlans.find((p) => p.planType === "daily" && p.periodKey === date);
  const plan: PeriodPlan = existing ?? {
    id: `plan-d-${date}`,
    userId: profile.id,
    planType: "daily",
    periodKey: date,
    layoutMode,
    priorities: ["", "", ""],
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

  const dayTasks = data.tasks.filter((t) => !t.deletedAt && t.dueDate === date);
  const todayWater = data.waterEntries.filter((w) => w.entryDate === date).reduce((s, w) => s + w.amountMl, 0);
  const prayerTimes = useMemo(() => {
    try {
      return calculatePrayerTimes(date, profile.latitude, profile.longitude, profile.timezone, preferences.prayerSettings);
    } catch {
      return null;
    }
  }, [date, profile.latitude, profile.longitude, profile.timezone, preferences.prayerSettings]);

  async function save(patch: Partial<PeriodPlan>) {
    await upsertItem("periodPlans", { ...plan, ...patch, updatedAt: new Date().toISOString() });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="المخطط اليومي"
        subtitle={`${formatDateLocalized(date, profile.preferredLanguage)}${profile.showHijri ? ` • ${getHijriDate(date, profile.preferredLanguage, profile.hijriOffsetDays)}` : ""}`}
        action={
          <div className="day-controls">
            <Input aria-label={tr("تاريخ الخطة")} type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-auto min-h-[40px]" />
            <Tabs
              items={[
                { key: "structured", label: "منظم" },
                { key: "minimal", label: "بسيط" },
              ]}
              active={layoutMode}
              onChange={(k) => {
                const mode = k as "structured" | "minimal";
                setLayoutMode(mode);
                updatePreferences({ dailyLayout: mode });
              }}
            />
          </div>
        }
      />

      {layoutMode === "structured" && <Schedule date={date}/>}
      {/* Top 3 Priorities */}
      <Card className="priority-list space-y-3">
        <h2 className="text-sm font-bold text-ink">{tr("أولوياتي الثلاث")}</h2>
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-bold text-primary">
                {i + 1}
              </span>
              <Input
                value={plan.priorities[i] || ""}
                onChange={(e) => {
                  const next = [...plan.priorities];
                  while (next.length < 3) next.push("");
                  next[i] = e.target.value;
                  save({ priorities: next });
                }}
                placeholder={`الأولوية ${i + 1}...`}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Tasks */}
      {layoutMode === "minimal" && <Card className="space-y-3">
        <h2 className="text-sm font-bold text-ink">{tr("مهام اليوم")}</h2>
        <div className="flex gap-2">
          <Input
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="أضيفي مهمة لليوم…"
            onKeyDown={async (e) => {
              if (e.key === "Enter" && newTask.trim()) {
                const now = new Date().toISOString();
                await upsertItem("tasks", {
                  id: uid(),
                  userId: profile.id,
                  title: newTask.trim(),
                  description: "",
                  dueDate: date,
                  priority: "medium",
                  status: "todo",
                  isTopThree: false,
                  category: "general",
                  tags: [],
                  subtasks: [],
                  notes: "",
                  createdAt: now,
                  updatedAt: now,
                });
                setNewTask("");
              }
            }}
          />
          <Button
            onClick={async () => {
              if (!newTask.trim()) return;
              const now = new Date().toISOString();
              await upsertItem("tasks", {
                id: uid(),
                userId: profile.id,
                title: newTask.trim(),
                description: "",
                dueDate: date,
                priority: "medium",
                status: "todo",
                isTopThree: false,
                category: "general",
                tags: [],
                subtasks: [],
                notes: "",
                createdAt: now,
                updatedAt: now,
              });
              setNewTask("");
            }}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {dayTasks.length === 0 ? (
          <p className="text-xs text-muted">لا توجد مهام مسجلة لهذا اليوم.</p>
        ) : (
          <div className="space-y-1.5">
            {dayTasks.map((t) => {
              const done = t.status === "completed";
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    upsertItem("tasks", {
                      ...t,
                      status: done ? "todo" : "completed",
                      completedAt: done ? undefined : new Date().toISOString(),
                    })
                  }
                  className="flex w-full min-h-[44px] items-center gap-3 rounded-xl bg-bg px-3 py-2 text-start text-sm cursor-pointer"
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${done ? "bg-primary border-primary text-primary-text" : "border-line"}`}>
                    {done ? <Check className="h-3 w-3" /> : null}
                  </span>
                  <span className={done ? "line-through text-muted" : ""}>{t.title}</span>
                </button>
              );
            })}
          </div>
        )}
      </Card>}

      {layoutMode === "structured" ? (
        <>
          {/* Time Blocking (supports Prayer anchors!) */}
          <Card className="space-y-3">
            <h2 className="text-sm font-bold text-ink">{tr("توزيع وقتي")}</h2>
            <div className="grid grid-cols-1 gap-2">
              <Input value={blockTitle} onChange={(e) => setBlockTitle(e.target.value)} placeholder={tr("عنوان الفترة...")} className="sm:col-span-2" />
              <Input type="time" value={blockStart} onChange={(e) => setBlockStart(e.target.value)} />
              <Input type="time" value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={prayerAnchor}
                onChange={(e) => setPrayerAnchor(e.target.value)}
                className="min-h-[40px] rounded-xl border border-line bg-surface px-3 text-xs"
              >
                <option value="">{tr("دون ربط بصلاة")}</option>
                <option value="after_fajr">بعد الفجر {prayerTimes ? `(${prayerTimes.fajr})` : ""}</option>
                <option value="after_dhuhr">بعد الظهر {prayerTimes ? `(${prayerTimes.dhuhr})` : ""}</option>
                <option value="after_asr">بعد العصر {prayerTimes ? `(${prayerTimes.asr})` : ""}</option>
                <option value="after_maghrib">بعد المغرب {prayerTimes ? `(${prayerTimes.maghrib})` : ""}</option>
                <option value="after_isha">بعد العشاء {prayerTimes ? `(${prayerTimes.isha})` : ""}</option>
              </select>
              <Button
                size="sm"
                onClick={() => {
                  if (!blockTitle.trim()) return;
                  if (!blockStart || !blockEnd || blockStart >= blockEnd) return notify("اختاري نهاية بعد بداية الفترة.", "warning");
                  save({
                    timeBlocks: [
                      ...plan.timeBlocks,
                      { id: uid(), start: blockStart, end: blockEnd, title: blockTitle.trim(), prayerAnchor: prayerAnchor || undefined },
                    ],
                  });
                  setBlockTitle("");
                }}
              >
                إضافة فترة
              </Button>
            </div>
            <div className="space-y-1.5">
              {plan.timeBlocks.map((b) => (
                <div key={b.id} className="flex items-center justify-between rounded-xl bg-surface-alt px-3 py-2 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-primary tabular-nums">{b.start} – {b.end}</span>
                    {b.prayerAnchor ? <span className="rounded-full bg-accent/25 px-2 py-0.5 text-[10px]">{b.prayerAnchor}</span> : null}
                    <span>{b.title}</span>
                  </div>
                  <button type="button" onClick={() => save({ timeBlocks: plan.timeBlocks.filter((x) => x.id !== b.id) })} className="text-muted hover:text-danger cursor-pointer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </Card>

          <Card className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span>الماء اليوم: <strong>{todayWater} مل</strong></span>
            <span>الإنفاق المسجل: <strong>{data.transactions.filter((t) => t.kind === "expense" && t.currency === profile.preferredCurrency && t.txDate === date).reduce((s, t) => s + t.amount, 0)} {profile.preferredCurrency}</strong></span>
          </Card>
        </>
      ) : null}

      <Card className="space-y-3">
        <Field label="تأمل اليوم وملاحظات">
          <Textarea
            value={plan.reflection}
            onChange={(e) => save({ reflection: e.target.value })}
            placeholder="كيف مر يومك؟ ما الذي سار بشكل جيد؟"
          />
        </Field>
        <Button size="sm" onClick={() => notify("تم حفظ مخطط اليوم.")}>حفظ</Button>
      </Card>
      <Decoration id={"daily-"+date}/>
    </div>
  );
}
