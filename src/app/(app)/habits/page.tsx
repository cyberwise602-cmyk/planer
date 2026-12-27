"use client";

import React, { useState } from "react";
import { Check, Coffee, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
  ProgressBar,
  Select,
} from "@/components/ui/Primitives";
import { triggerCelebration } from "@/components/ui/CelebrationHost";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { LIFE_AREAS } from "@/lib/constants";
import { addDays, toISODate } from "@/lib/domain/dates";
import { calculateHabitStats } from "@/lib/domain/habits";
import { uid } from "@/lib/utils";
import type { Habit } from "@/types/models";

export default function HabitsPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const todayIso = toISODate(new Date(), profile.timezone);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [selectedHabitId, setSelectedHabitId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "personal_development",
    habitKind: "positive" as Habit["habitKind"],
    frequency: "daily" as Habit["frequency"],
    targetCount: "1",
    unit: "",
    difficulty: "easy" as Habit["difficulty"],
    stackAfter: "",
    goalId: "",
    color: "#6F8B74",
  });

  const activeHabits = data.habits.filter((h) => !h.isArchived);
  const last12Weeks = Array.from({ length: 84 }, (_, i) => addDays(todayIso, -(83 - i)));

  async function createHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("habits", {
      id: uid(),
      userId: profile.id,
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      habitKind: form.habitKind,
      frequency: form.frequency,
      targetDays: form.frequency === "weekdays" ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6],
      targetCount: Number(form.targetCount) || 1,
      unit: form.unit || undefined,
      difficulty: form.difficulty,
      stackAfter: form.stackAfter.trim() || undefined,
      goalId: form.goalId || undefined,
      restDays: [],
      color: form.color,
      icon: "check",
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    });
    setSheetOpen(false);
    setForm({ ...form, title: "", description: "", stackAfter: "" });
    notify("تمت إضافة العادة بنجاح.");
  }

  async function toggleDay(habit: Habit, dateIso: string, status: "completed" | "rest") {
    const existing = data.habitEntries.find((e) => e.habitId === habit.id && e.entryDate === dateIso);
    const now = new Date().toISOString();
    if (existing && existing.status === status) {
      await removeItem("habitEntries", existing.id);
      return;
    }
    if (status === "completed") {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(16);
      triggerCelebration(habit.color || "#3E6250");
    }
    await upsertItem("habitEntries", {
      id: existing?.id || `he-${habit.id}-${dateIso}`,
      userId: profile.id,
      habitId: habit.id,
      entryDate: dateIso,
      status,
      value: status === "completed" ? habit.targetCount : 0,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
  }

  const weekDates = Array.from({ length: 7 }, (_, i) => addDays(todayIso, -(6 - i)));

  return (
    <div className="space-y-4">
      <PageHeader
        title="عاداتي"
        subtitle="تابعي تقدّمك وحدّدي أيام الراحة."
        action={<Button size="sm" onClick={() => setSheetOpen(true)}><Plus className="h-4 w-4" /><span>عادة جديدة</span></Button>}
      />

      {activeHabits.length === 0 ? (
        <div className="flex flex-col items-center text-center py-6 space-y-3">
          <StoryIllustration name="cute-flower-habit" alt="عاداتي" size="lg" className="h-36 w-36 rounded-3xl animate-float" priority />
          <h2 className="font-editorial text-xl font-bold text-ink">أيّ عادة تودّين تجربتها؟</h2>
          <p className="text-xs text-muted max-w-[260px]">القراءة 10 دقائق، شرب الماء، العناية بالبشرة، أو المشي بهدوء.</p>
          <Button size="sm" onClick={() => setSheetOpen(true)}>إضافة عادة</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {activeHabits.map((habit) => {
            const stats = calculateHabitStats(habit, data.habitEntries, todayIso);
            const showHeatmap = selectedHabitId === habit.id;
            return (
              <Card key={habit.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: habit.color }} />
                      <h2 className="text-base font-bold text-ink">{habit.title}</h2>
                      <Badge>{habit.habitKind === "reduction" ? "تقليل" : habit.habitKind === "quantitative" ? "كمية" : "إيجابية"}</Badge>
                    </div>
                    {habit.stackAfter ? <p className="text-xs text-muted mt-0.5">بعد: {habit.stackAfter}</p> : null}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="sm"
                      variant={stats.restToday ? "secondary" : "ghost"}
                      aria-label="يوم راحة"
                      title="تسجيل يوم راحة"
                      onClick={() => toggleDay(habit, todayIso, "rest")}
                    >
                      <Coffee className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant={stats.completedToday ? "primary" : "outline"}
                      onClick={() => toggleDay(habit, todayIso, "completed")}
                    >
                      <Check className={stats.completedToday?"size-4 animate-bloom":"size-4"} />
                      <span>{stats.completedToday ? "تم" : "اليوم"}</span>
                    </Button>
                  </div>
                </div>

                {/* 7-day strip */}
                <div className="grid grid-cols-7 gap-1 text-center">
                  {weekDates.map((iso) => {
                    const entry = data.habitEntries.find((e) => e.habitId === habit.id && e.entryDate === iso);
                    const done = entry?.status === "completed";
                    const rest = entry?.status === "rest";
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => toggleDay(habit, iso, "completed")}
                        className={`min-h-[40px] rounded-xl border text-[11px] font-medium cursor-pointer transition-colors ${
                          done
                            ? "border-transparent bg-primary text-primary-text"
                            : rest
                              ? "border-accent bg-accent/20 text-ink"
                              : "border-line bg-bg text-muted"
                        }`}
                      >
                        {Number(iso.slice(8, 10))}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap justify-between gap-2 text-xs text-muted">
                    <span>سلسلة لطيفة: <strong className="text-ink">{stats.currentStreak}</strong> يوم</span>
                    <span>الأسبوع: <strong className="text-ink">{stats.consistency7Pct}%</strong></span>
                    <span>الشهر: <strong className="text-ink">{stats.consistency30Pct}%</strong></span>
                  </div>
                  <ProgressBar value={stats.consistency30Pct} />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedHabitId(showHeatmap ? null : habit.id)}
                    className="text-xs font-medium text-primary hover:underline cursor-pointer"
                  >
                    {showHeatmap ? "إخفاء الخريطة الحرارية" : "عرض الخريطة الحرارية (12 أسبوعًا)"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem("habits", habit.id, true)}
                    aria-label="حذف العادة"
                    className="text-muted hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {showHeatmap ? (
                  <div className="grid grid-cols-12 gap-1 pt-2 border-t border-line">
                    {last12Weeks.map((iso) => {
                      const e = data.habitEntries.find((x) => x.habitId === habit.id && x.entryDate === iso);
                      return (
                        <div
                          key={iso}
                          title={`${iso}: ${e?.status || "غير مسجل"}`}
                          className="aspect-square rounded-sm border border-line/40"
                          style={{
                            backgroundColor:
                              e?.status === "completed"
                                ? habit.color
                                : e?.status === "rest"
                                  ? "var(--accent)"
                                  : "var(--surface-alt)",
                            opacity: e ? 1 : 0.65,
                          }}
                        />
                      );
                    })}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="عادة جديدة">
        <form onSubmit={createHabit} className="space-y-3.5">
          <Field label="اسم العادة">
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="مثال: القراءة، المشي، تقليل التصفح" />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="النوع">
              <Select value={form.habitKind} onChange={(e) => setForm({ ...form, habitKind: e.target.value as Habit["habitKind"] })}>
                <option value="positive">بناء عادة إيجابية</option>
                <option value="reduction">تقليل عادة</option>
                <option value="quantitative">كمية (صفحات/دقائق)</option>
              </Select>
            </Field>
            <Field label="التكرار">
              <Select value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value as Habit["frequency"] })}>
                <option value="daily">يومي</option>
                <option value="weekdays">أيام العمل</option>
                <option value="weekly">أسبوعي</option>
                <option value="monthly">شهري</option>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="المجال">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {LIFE_AREAS.map((a) => <option key={a.key} value={a.key}>{a.ar}</option>)}
              </Select>
            </Field>
            <Field label="الصعوبة">
              <Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as Habit["difficulty"] })}>
                <option value="easy">سهلة</option>
                <option value="medium">متوسطة</option>
                <option value="hard">تحدٍ</option>
              </Select>
            </Field>
          </div>
          <Field label="ربط بعادة أخرى (Habit Stacking)">
            <Input value={form.stackAfter} onChange={(e) => setForm({ ...form, stackAfter: e.target.value })} placeholder="مثال: بعد صلاة الفجر، بعد قهوة الصباح" />
          </Field>
          <Field label="ربط بهدف">
            <Select value={form.goalId} onChange={(e) => setForm({ ...form, goalId: e.target.value })}>
              <option value="">بدون ربط</option>
              {data.goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </Select>
          </Field>
          <Field label="اللون">
            <Input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="h-11 p-1" />
          </Field>
          <Button type="submit" className="w-full">حفظ العادة</Button>
        </form>
      </BottomSheet>
    </div>
  );
}
