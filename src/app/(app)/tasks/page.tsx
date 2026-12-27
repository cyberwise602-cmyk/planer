"use client";

import React, { useMemo, useRef, useState } from "react";
import { CalendarArrowUp, Check, ListChecks, Plus, Repeat, Star, Trash2, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, EmptyState, Field, Input, PageHeader, Select, Tabs, Textarea } from "@/components/ui/Primitives";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { triggerCelebration } from "@/components/ui/CelebrationHost";
import { addDays, toISODate } from "@/lib/domain/dates";
import { computeNextRecurrenceDate } from "@/lib/domain/holidays2027";
import { uid } from "@/lib/utils";
import type { Task, TaskSubtask } from "@/types/models";

const RECURRENCE_LABELS: Record<string, string> = {
  none: "بدون تكرار",
  daily: "يوميًا",
  weekdays: "أيام العمل",
  weekly: "أسبوعيًا",
  monthly: "شهريًا",
};

const QUADRANTS: {
  key: NonNullable<Task["eisenhowerQuadrant"]>;
  title: string;
  subtitle: string;
}[] = [
  { key: "do_first", title: "عاجل ومهم", subtitle: "أنجزه الآن" },
  { key: "schedule", title: "مهم وغير عاجل", subtitle: "خطّط له بهدوء" },
  { key: "delegate", title: "عاجل وأقل أهمية", subtitle: "فوّضه أو اختصره" },
  { key: "eliminate", title: "لاحقًا / اختياري", subtitle: "عند توفر وقت" },
];

function inferQuadrant(t: Task): NonNullable<Task["eisenhowerQuadrant"]> {
  if (t.eisenhowerQuadrant) return t.eisenhowerQuadrant;
  if (t.priority === "urgent") return "do_first";
  if (t.priority === "high") return "schedule";
  if (t.priority === "medium") return "delegate";
  return "eliminate";
}

export default function TasksPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const todayIso = toISODate(new Date(), profile.timezone);
  const tomorrowIso = addDays(todayIso, 1);

  const [view, setView] = useState("today");
  const [quickTitle, setQuickTitle] = useState("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [subtaskDraft, setSubtaskDraft] = useState("");
  const touchStartX = useRef<number | null>(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    dueDate: todayIso, dueTime: "",
    priority: "medium" as Task["priority"],
    category: "personal_development",
    goalId: "",
    isTopThree: false,
    recurrenceFreq: "none" as "none" | "daily" | "weekly" | "weekdays" | "monthly",
    eisenhowerQuadrant: "" as "" | NonNullable<Task["eisenhowerQuadrant"]>,
    subtasks: [] as TaskSubtask[],
  });

  const active = useMemo(() => data.tasks.filter((t) => !t.deletedAt), [data.tasks]);
  const openTasks = useMemo(
    () => active.filter((t) => t.status !== "completed" && t.status !== "archived"),
    [active]
  );

  const list = useMemo(() => {
    switch (view) {
      case "today": return active.filter((t) => t.dueDate === todayIso && t.status !== "archived");
      case "upcoming": return active.filter((t) => t.dueDate && t.dueDate > todayIso && t.status !== "completed" && t.status !== "archived");
      case "overdue": return active.filter((t) => t.dueDate && t.dueDate < todayIso && t.status !== "completed" && t.status !== "archived");
      case "inbox": return active.filter((t) => !t.dueDate && t.status !== "completed" && t.status !== "archived");
      case "done": return active.filter((t) => t.status === "completed");
      default: return active.filter((t) => t.status !== "archived");
    }
  }, [active, view, todayIso]);

  async function toggleComplete(t: Task) {
    const done = t.status === "completed";
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(18);
    }
    if (!done) triggerCelebration();
    const now = new Date().toISOString();
    await upsertItem("tasks", {
      ...t,
      status: done ? "todo" : "completed",
      completedAt: done ? undefined : now,
    });

    // If completing a recurring task, automatically schedule its next occurrence
    const freq = t.recurrence?.frequency;
    if (!done && freq && freq !== "none") {
      const nextDate = computeNextRecurrenceDate(t.dueDate || todayIso, freq);
      if (nextDate) {
        await upsertItem("tasks", {
          ...t,
          id: uid(),
          dueDate: nextDate,
          status: "todo",
          completedAt: undefined,
          subtasks: t.subtasks.map((s) => ({ ...s, completed: false })),
          createdAt: now,
          updatedAt: now,
        });
        notify(`أُنجزت المهمة وتكرّرت تلقائيًا ليوم ${nextDate}.`);
      }
    }
  }

  async function quickAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const now = new Date().toISOString();
    const title = quickTitle.trim();
    const dueDate = /(غدًا|غدا|بكرة|tomorrow)/i.test(title) ? tomorrowIso : view === "inbox" ? undefined : todayIso;
    await upsertItem("tasks", {
      id: uid(),
      userId: profile.id,
      title,
      description: "",
      dueDate,
      priority: "medium",
      status: dueDate ? "todo" : "inbox",
      isTopThree: false,
      category: "general",
      tags: [],
      subtasks: [],
      notes: "",
      createdAt: now,
      updatedAt: now,
    });
    setQuickTitle("");
    notify("أُضيفت المهمة.");
  }

  function openNewTask() {
    setEditing(null);
    setSubtaskDraft("");
    setForm({
      title: "",
      description: "",
      dueDate: todayIso, dueTime: "",
      priority: "medium",
      category: "personal_development",
      goalId: "",
      isTopThree: false,
      recurrenceFreq: "none",
      eisenhowerQuadrant: "",
      subtasks: [],
    });
    setSheetOpen(true);
  }

  function openEditTask(t: Task) {
    setEditing(t);
    setSubtaskDraft("");
    setForm({
      title: t.title,
      description: t.description,
      dueDate: t.dueDate || "", dueTime: t.dueTime || "",
      priority: t.priority,
      category: t.category,
      goalId: t.goalId || "",
      isTopThree: t.isTopThree,
      recurrenceFreq: t.recurrence?.frequency || "none",
      eisenhowerQuadrant: t.eisenhowerQuadrant || "",
      subtasks: t.subtasks || [],
    });
    setSheetOpen(true);
  }

  return (
    <div className="space-y-4 pb-6">
      <PageHeader
        title="المهام"
        action={
          <button
            type="button"
            onClick={openNewTask}
            aria-label="مهمة جديدة"
            className="h-9 w-9 flex items-center justify-center rounded-full bg-primary text-primary-text cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        }
      />

      <Tabs
        items={[
          { key: "today", label: "اليوم" },
          { key: "upcoming", label: "القادمة" },
          { key: "eisenhower", label: "أيزنهاور" },
          { key: "overdue", label: "متأخرة" },
          { key: "inbox", label: "الوارد" },
          { key: "done", label: "مكتملة" },
          { key: "all", label: "الكل" },
        ]}
        active={view}
        onChange={setView}
      />

      {view !== "eisenhower" && (
        <form onSubmit={quickAdd} className="field-line flex items-center gap-2.5 py-2 hairline-b">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-dashed border-ink/30 text-muted">
            <Plus className="h-3 w-3" />
          </span>
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="مهمة جديدة... (أضف كلمة «غدًا» للجدولة)"
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-muted/60"
          />
          {quickTitle.trim() ? <button type="submit" className="text-xs font-semibold text-primary cursor-pointer">إضافة</button> : null}
        </form>
      )}

      {/* EISENHOWER MATRIX VIEW */}
      {view === "eisenhower" ? (
        <div className="grid grid-cols-1 gap-3">
          {QUADRANTS.map((q) => {
            const qTasks = openTasks.filter((t) => inferQuadrant(t) === q.key);
            return (
              <section key={q.key} className="alive-card bg-surface-alt space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-extrabold text-primary">{q.title}</h2>
                    <p className="text-[11px] text-ink/70">{q.subtitle}</p>
                  </div>
                  <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold tabular-nums text-primary">
                    {qTasks.length}
                  </span>
                </div>
                {qTasks.length === 0 ? (
                  <p className="text-xs text-muted/80 py-1">لا مهام في هذا المربع.</p>
                ) : (
                  <div className="space-y-1.5">
                    {qTasks.map((t) => (
                      <div key={t.id} className="flex items-center gap-2.5 rounded-2xl bg-surface/90 px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => toggleComplete(t)}
                          aria-label={t.title}
                          className="h-5 w-5 shrink-0 rounded-full border-[1.5px] border-ink/30 cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => openEditTask(t)}
                          className="flex-1 text-start text-sm text-ink truncate cursor-pointer"
                        >
                          {t.title}
                        </button>
                        {t.dueDate ? <span className="text-[10px] text-muted tabular-nums">{t.dueDate.slice(5)}</span> : null}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : list.length === 0 ? (
        <div className="flex flex-col items-center text-center py-6 space-y-2.5">
          <StoryIllustration name="cute-cat-tasks" alt="قائمة المهام" size="lg" className="h-36 w-36 rounded-3xl animate-float" priority />
          <h2 className="font-editorial text-xl font-bold text-ink">لا مهام هنا بعد</h2>
          <p className="text-xs text-muted max-w-[250px]">اضغطي على + لإضافة مهمتك الأولى.</p>
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-[11px] text-muted/80 px-1">
            اسحب يمينًا للإنجاز · يسارًا للتأجيل للغد
          </p>
          <div className="divide-y divide-ink/8 overflow-hidden">
            {list.map((t) => {
              const done = t.status === "completed";
              const freq = t.recurrence?.frequency;
              const subDone = (t.subtasks || []).filter((s) => s.completed).length;
              const subTotal = (t.subtasks || []).length;

              const postponeTomorrow = () => {
                if (typeof navigator !== "undefined" && "vibrate" in navigator) {
                  navigator.vibrate(12);
                }
                upsertItem("tasks", {
                  ...t,
                  dueDate: tomorrowIso,
                  status: "todo",
                });
                notify(`أُجّلت «${t.title}» إلى الغد.`);
              };

              return (
                <div key={t.id} className="relative overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-between px-4 text-[11px] font-semibold"
                  >
                    <span className="text-primary">إنجاز ✓</span>
                    <span className="text-primary">تأجيل للغد →</span>
                  </div>
                  <div
                    onTouchStart={(e) => {
                      touchStartX.current = e.touches[0]?.clientX ?? null;
                    }}
                    onTouchEnd={(e) => {
                      const startX = touchStartX.current;
                      touchStartX.current = null;
                      const endX = e.changedTouches[0]?.clientX;
                      if (startX === null || endX === undefined) return;
                      const dx = endX - startX;
                      if (dx > 72) {
                        toggleComplete(t);
                      } else if (dx < -72 && !done) {
                        postponeTomorrow();
                      }
                    }}
                    className="relative z-10 flex items-start gap-3 py-3 bg-bg group touch-pan-y"
                  >
                    <button
                      type="button"
                      aria-pressed={done}
                      aria-label={t.title}
                      onClick={() => toggleComplete(t)}
                      className={`mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-[1.5px] cursor-pointer transition-all ${
                        done ? "border-primary bg-primary text-primary-text animate-check" : "border-ink/28"
                      }`}
                    >
                      {done ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditTask(t)}
                      className="min-w-0 flex-1 text-start cursor-pointer"
                    >
                      <p className={`text-[15px] leading-snug ${done ? "line-through text-muted/70" : "text-ink"}`}>
                        {t.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-muted">
                        {t.dueDate ? <span className="tabular-nums">{t.dueDate}</span> : null}
                        {freq && freq !== "none" ? (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                            <Repeat className="h-2.5 w-2.5" />
                            {RECURRENCE_LABELS[freq]}
                          </span>
                        ) : null}
                        {subTotal > 0 ? (
                          <span className="inline-flex items-center gap-0.5 tabular-nums">
                            <ListChecks className="h-3 w-3" />
                            {subDone}/{subTotal}
                          </span>
                        ) : null}
                      </div>
                    </button>
                    {!done ? (
                      <button
                        type="button"
                        onClick={postponeTomorrow}
                        className="p-1 text-muted/45 hover:text-primary cursor-pointer"
                        aria-label="تأجيل للغد"
                        title="تأجيل للغد"
                      >
                        <CalendarArrowUp className="h-4 w-4" />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => upsertItem("tasks", { ...t, isTopThree: !t.isTopThree })}
                      className={`p-1 cursor-pointer ${t.isTopThree ? "text-accent" : "text-muted/35"}`}
                      aria-label="أولوية اليوم"
                    >
                      <Star className={`h-4 w-4 ${t.isTopThree ? "fill-current" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem("tasks", t.id, true)}
                      className="p-1 text-muted/35 hover:text-danger cursor-pointer"
                      aria-label="حذف"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={editing ? "تعديل المهمة" : "مهمة جديدة"}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!form.title.trim()) return;
            const now = new Date().toISOString();
            await upsertItem("tasks", {
              id: editing?.id || uid(),
              userId: profile.id,
              title: form.title.trim(),
              description: form.description.trim(),
              dueDate: form.dueDate || undefined, dueTime: form.dueTime || undefined,
              priority: form.priority,
              eisenhowerQuadrant: form.eisenhowerQuadrant || undefined,
              status: editing?.status || (form.dueDate ? "todo" : "inbox"),
              isTopThree: form.isTopThree,
              category: form.category,
              goalId: form.goalId || undefined,
              recurrence: form.recurrenceFreq !== "none" ? { frequency: form.recurrenceFreq } : undefined,
              tags: editing?.tags || [],
              subtasks: form.subtasks,
              notes: editing?.notes || "",
              createdAt: editing?.createdAt || now,
              updatedAt: now,
            });
            setSheetOpen(false);
            notify("تم الحفظ.");
          }}
          className="space-y-3.5"
        >
          <Field label="العنوان">
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="وقت المهمة (اختياري)"><Input type="time" value={form.dueTime} onChange={e=>setForm({...form,dueTime:e.target.value})}/></Field>
          <Field label="ملاحظات">
            <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="min-h-[64px]" />
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field label="التاريخ">
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </Field>
            <Field label="التكرار التلقائي">
              <Select
                value={form.recurrenceFreq}
                onChange={(e) => setForm({ ...form, recurrenceFreq: e.target.value as typeof form.recurrenceFreq })}
              >
                <option value="none">بدون تكرار</option>
                <option value="daily">يوميًا</option>
                <option value="weekdays">أيام العمل (أحد-خميس)</option>
                <option value="weekly">أسبوعيًا</option>
                <option value="monthly">شهريًا</option>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Field label="الأولوية">
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Task["priority"] })}>
                <option value="low">هادئة</option>
                <option value="medium">متوسطة</option>
                <option value="high">مهمة</option>
                <option value="urgent">عاجلة</option>
              </Select>
            </Field>
            <Field label="مربع أيزنهاور">
              <Select
                value={form.eisenhowerQuadrant}
                onChange={(e) => setForm({ ...form, eisenhowerQuadrant: e.target.value as typeof form.eisenhowerQuadrant })}
              >
                <option value="">تلقائي حسب الأولوية</option>
                {QUADRANTS.map((q) => (
                  <option key={q.key} value={q.key}>{q.title}</option>
                ))}
              </Select>
            </Field>
          </div>

          {/* Subtasks Builder */}
          <div className="space-y-2 rounded-2xl bg-bg p-3 border border-ink/7">
            <p className="text-xs font-bold text-ink">المهام الفرعية (خطوات صغيرة)</p>
            <div className="flex gap-2">
              <Input
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                placeholder="أضف خطوة فرعية…"
                className="min-h-[38px] text-xs bg-surface"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && subtaskDraft.trim()) {
                    e.preventDefault();
                    setForm({
                      ...form,
                      subtasks: [...form.subtasks, { id: uid(), title: subtaskDraft.trim(), completed: false }],
                    });
                    setSubtaskDraft("");
                  }
                }}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  if (!subtaskDraft.trim()) return;
                  setForm({
                    ...form,
                    subtasks: [...form.subtasks, { id: uid(), title: subtaskDraft.trim(), completed: false }],
                  });
                  setSubtaskDraft("");
                }}
              >
                +
              </Button>
            </div>
            {form.subtasks.map((st) => (
              <div key={st.id} className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={st.completed}
                  onChange={() =>
                    setForm({
                      ...form,
                      subtasks: form.subtasks.map((x) => (x.id === st.id ? { ...x, completed: !x.completed } : x)),
                    })
                  }
                />
                <span className={`flex-1 ${st.completed ? "line-through text-muted" : "text-ink"}`}>{st.title}</span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, subtasks: form.subtasks.filter((x) => x.id !== st.id) })}
                  className="text-muted hover:text-danger cursor-pointer"
                  aria-label="حذف الخطوة"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <Field label="ربط بهدف">
            <Select value={form.goalId} onChange={(e) => setForm({ ...form, goalId: e.target.value })}>
              <option value="">بدون هدف</option>
              {data.goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </Select>
          </Field>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isTopThree} onChange={(e) => setForm({ ...form, isTopThree: e.target.checked })} />
            <span>تثبيت ضمن أولويات اليوم الثلاث</span>
          </label>

          <Button type="submit" className="w-full">حفظ المهمة</Button>
        </form>
      </BottomSheet>
    </div>
  );
}
