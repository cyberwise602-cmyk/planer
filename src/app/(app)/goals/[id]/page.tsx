"use client";
import { GoalSteps } from "@/components/planner/Schedule";

import React, { useState } from "react";
import { Summit, Rosette } from "@/components/ui/Folio";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Check, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  BottomSheet, Button,
  EmptyState,
  Field,
  Input,
  SectionHeader,
  Select,
  Textarea,
} from "@/components/ui/Primitives";
import { LIFE_AREAS } from "@/lib/constants";
import { calculateGoalProgress } from "@/lib/domain/goals";
import { uid } from "@/lib/utils";
import type { Goal } from "@/types/models";

/**
 * Editorial Goal Story Page — calm tinted header, vertical milestone timeline,
 * open linked-task checklist, and gentle reflection notebook.
 */
export default function GoalDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data, upsertItem, removeItem, notify } = useApp();
  const [milestoneTitle, setMilestoneTitle] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");

  const [editing,setEditing] = useState(false);
  const [celebration,setCelebration] = useState("");
  const goal = data.goals.find((g) => g.id === params.id);
  if (!goal) {
    return (
      <EmptyState
        variant="leaf"
        title="الهدف غير موجود"
        action={<Button onClick={() => router.push("/goals")}>العودة إلى أهدافي</Button>}
      />
    );
  }

  const area = LIFE_AREAS.find((a) => a.key === goal.category);
  const tone = "var(--primary)";
  const linkedTasks = data.tasks.filter((t) => t.goalId === goal.id && !t.deletedAt);
  const pct = calculateGoalProgress(goal, linkedTasks);

  async function save(patch: Partial<Goal>) {
    const next = {...goal!,...patch};
    if((pct<100 && calculateGoalProgress(next,linkedTasks)===100) || (patch.status==="completed" && goal!.status!=="completed"))setCelebration("حققت هدفك!");
    else if(patch.milestones?.some(m=>m.completed && !goal!.milestones.find(old=>old.id===m.id)?.completed))setCelebration("خطوة جديدة في رحلتك");
    await upsertItem("goals", { ...goal!, ...patch, updatedAt: new Date().toISOString() });
  }

  const next = goal.milestones.find(m=>!m.completed);
  return (
    <div className="story space-y-5 pb-6">
      <div className="spread">
        <Link className="index-link" href="/goals">→ أهدافي</Link>
        <button className="index-link" onClick={()=>setEditing(true)}>تحديث التقدّم</button>
      </div>
      <section className="aspiration" style={{backgroundColor:`color-mix(in srgb,${tone} 12%,var(--bg))`}}>
        <Summit tone={tone}/>
        <div><small>{area?.ar || goal.category}</small>
          <h1>{goal.title}</h1>
          {goal.deadline && <time>{goal.deadline}</time>}
        </div>
      </section>
      <div>
        <button className="spread w-full" onClick={()=>setEditing(true)}>
          <b dir="ltr" className="text-2xl tabular-nums">{pct}%</b>
          <span className="text-sm text-muted">{goal.measurementType==="milestones" ? `${goal.milestones.filter(m=>m.completed).length} من ${goal.milestones.length} محطات` : goal.measurementType==="binary" ? (pct===100?"مكتمل":"قيد التنفيذ") : <bdi dir="ltr">{goal.currentValue.toLocaleString()} / {goal.targetValue.toLocaleString()} {goal.currency||goal.unit}</bdi>}</span>
        </button>
        <div className="h-2 mt-2 bg-ink/10 rounded-full overflow-hidden"><div className="h-full transition-all duration-500" style={{backgroundColor:tone,width:pct+"%"}}/></div>
      </div>
      {goal.whyItMatters && <blockquote className="font-editorial text-xl text-center">«{goal.whyItMatters}»</blockquote>}
      {pct<100 && (next || goal.firstStep) && <p className="text-sm"><b className="text-primary me-2">خطوتي التالية</b>{next?.title||goal.firstStep}</p>}
      <BottomSheet open={editing} title="تقدّم الهدف" onClose={()=>setEditing(false)}>
        <div className="space-y-4">
          {goal.measurementType !== "milestones" && goal.measurementType !== "binary" ? (
            <div className="flex items-center gap-2 text-xs">
              <input
                type="number"
                value={goal.currentValue}
                onChange={(e) => save({ currentValue: Number(e.target.value) || 0 })}
                aria-label="القيمة الحالية" className="w-28 rounded-xl border border-ink/12 bg-surface px-2.5 py-1.5 text-center font-semibold tabular-nums"
              />
              <span className="text-muted">/ {goal.targetValue} {goal.currency || goal.unit || ""}</span>
            </div>
          ) : (
            <span className="text-xs text-muted">{goal.milestones.filter((m) => m.completed).length} / {goal.milestones.length} معالم</span>
          )}
          <Select
            value={goal.status}
            onChange={(e) => {
              save({ status: e.target.value as Goal["status"] });
              notify("حُفظ التغيير.");
            }}
            className="w-auto min-h-[36px] text-xs"
          >
            <option value="active">نشط</option>
            <option value="paused">استراحة مؤقتة</option>
            <option value="completed">مكتمل</option>
            <option value="archived">مؤرشف</option>
            <option value="abandoned">تخليت عنه بسلام</option>
          </Select>
          <Button className="w-full" onClick={()=>setEditing(false)}>تمّ</Button>
        </div>
      </BottomSheet>
      <BottomSheet open={!!celebration} onClose={()=>setCelebration("")} title={celebration}>
        <Rosette className="animate-bloom mx-auto size-24 text-primary"/>
        <p className="text-center font-editorial text-2xl my-5">{pct===100 && goal.personalReward ? goal.personalReward : goal.title}</p>
        <Button className="w-full" onClick={()=>setCelebration("")}>متابعة</Button>
      </BottomSheet>

      <GoalSteps goal={goal}/>
      {/* Vertical Milestone Timeline */}
      <section className="space-y-3">
        <SectionHeader title="محطّات الرحلة" withDot />
        {goal.milestones.length > 0 ? (
          <div className="relative before:absolute before:top-5 before:bottom-5 before:start-[11px] before:w-[1.5px] before:bg-ink/10">
            {goal.milestones.map((m) => (
              <div key={m.id} className="relative flex items-center gap-3 ps-9 min-h-12">
                <button
                  type="button"
                  onClick={() =>
                    save({
                      milestones: goal.milestones.map((x) =>
                        x.id === m.id ? { ...x, completed: !x.completed, completedAt: !x.completed ? new Date().toISOString() : undefined } : x
                      ),
                    })
                  }
                  aria-label={m.title} aria-pressed={m.completed} className="absolute start-0 after:absolute after:-inset-3 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 cursor-pointer transition-all"
                  style={{
                    borderColor: tone,
                    backgroundColor: m.completed ? tone : "var(--bg)",
                    color: m.completed ? "var(--primary-text)" : "transparent",
                  }}
                >
                  {m.completed ? <Check className="h-3 w-3" strokeWidth={2.8} /> : null}
                </button>
                <span className={`flex-1 text-sm ${m.completed ? "line-through text-muted" : "text-ink"}`}>{m.title}</span>
                <button type="button" onClick={() => save({ milestones: goal.milestones.filter((x) => x.id !== m.id) })} aria-label="حذف المحطة" className="touch-target grid place-items-center text-muted hover:text-danger cursor-pointer">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <div className="flex items-center gap-2">
          <Input value={milestoneTitle} onChange={(e) => setMilestoneTitle(e.target.value)} placeholder="أضف محطة قادمة..." />
          <Button
            size="icon" aria-label="إضافة محطة"
            onClick={() => {
              if (!milestoneTitle.trim()) return;
              save({ milestones: [...goal.milestones, { id: uid(), title: milestoneTitle.trim(), completed: false }] });
              setMilestoneTitle("");
            }}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </section>

      {/* Linked Tasks */}
      <section className="space-y-3">
        <SectionHeader title="مهام مرتبطة بهذا الهدف" withDot />
        <div className="divide-y divide-ink/7">
          {linkedTasks.map((t) => {
            const done = t.status === "completed";
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => upsertItem("tasks", { ...t, status: done ? "todo" : "completed" })}
                className="flex w-full items-center gap-3 py-2.5 text-start cursor-pointer"
              >
                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] ${done ? "border-primary bg-primary text-primary-text" : "border-ink/28"}`}>
                  {done ? <Check className="h-3 w-3" /> : null}
                </span>
                <span className={`text-sm ${done ? "line-through text-muted" : "text-ink"}`}>{t.title}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <Input value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder="إضافة مهمة مرتبطة..." />
          <Button
            size="sm"
            variant="secondary"
            onClick={async () => {
              if (!newTaskTitle.trim()) return;
              const now = new Date().toISOString();
              await upsertItem("tasks", {
                id: uid(),
                userId: goal.userId,
                goalId: goal.id,
                title: newTaskTitle.trim(),
                description: "",
                priority: "medium",
                status: "todo",
                isTopThree: false,
                category: goal.category,
                tags: [],
                subtasks: [],
                notes: "",
                createdAt: now,
                updatedAt: now,
              });
              setNewTaskTitle("");
            }}
          >
            إضافة
          </Button>
        </div>
      </section>

      {/* Reflection Paper Note */}
      <section className="space-y-4 hairline-t pt-4">
        <Field label="لماذا يهمّني هذا الهدف؟">
          <Textarea value={goal.whyItMatters} onChange={(e) => save({ whyItMatters: e.target.value })} className="field-line bg-transparent border-0 px-0 min-h-[60px]" />
        </Field>
        <Field label="تأملات وملاحظات الرحلة">
          <Textarea value={goal.reflectionNotes} onChange={(e) => save({ reflectionNotes: e.target.value })} placeholder="دوّن ما تتعلمه أثناء الطريق..." className="field-line bg-transparent border-0 px-0 min-h-[90px]" />
        </Field>
        <Field label="مكافأتي عند الإنجاز">
          <Input value={goal.personalReward} onChange={(e) => save({ personalReward: e.target.value })} className="field-line bg-transparent border-0 border-b border-ink/12 rounded-none px-0" />
        </Field>
      </section>
      <Button variant="ghost" className="text-danger" onClick={async()=>{
        await removeItem("goals",goal.id,true);
        router.push("/goals");
      }}><Trash2 size={15}/>حذف الهدف</Button>
    </div>
  );
}
