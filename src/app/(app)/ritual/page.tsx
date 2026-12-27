"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Moon, Plus, Sparkles, Sun } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Field, Input, PageHeader, Tabs, Textarea } from "@/components/ui/Primitives";
import { Sticker } from "@/components/ui/DiaryArt";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { MOOD_OPTIONS } from "@/lib/constants";
import { addDays, formatDateLocalized, toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

/**
 * 30-Second Guided Morning & Evening Check-in Ritual.
 * Morning: Intention -> Top 3 Priorities -> Mood Blossom.
 * Evening: Today's Win (+ optional Achievement Jar) -> Gratitude -> Safe Rollover to Tomorrow.
 */
export default function DailyRitualPage() {
  const { profile, data, upsertItem, notify } = useApp();
  const todayIso = toISODate(new Date(), profile.timezone);
  const tomorrowIso = addDays(todayIso, 1);
  const defaultPeriod = new Date().getHours() < 16 ? "morning" : "evening";

  const [period, setPeriod] = useState<"morning" | "evening">(defaultPeriod);
  const [step, setStep] = useState(1);

  // Morning state
  const existingLog = data.ritualLogs.find((r) => r.entryDate === todayIso);
  const [intention, setIntention] = useState(existingLog?.morningIntention || "");
  const [taskDraft, setTaskDraft] = useState("");
  const todayMood = data.moodEntries.find((m) => m.entryDate === todayIso);
  const [selectedMood, setSelectedMood] = useState(todayMood?.moodKey || "calm");

  // Evening state
  const [winText, setWinText] = useState(existingLog?.eveningWin || "");
  const [saveToJar, setSaveToJar] = useState(true);
  const [gratitudeLine, setGratitudeLine] = useState("");

  const todayTasks = useMemo(
    () => data.tasks.filter((t) => !t.deletedAt && t.dueDate === todayIso && t.status !== "archived"),
    [data.tasks, todayIso]
  );
  const unfinishedToday = useMemo(
    () => todayTasks.filter((t) => t.status !== "completed"),
    [todayTasks]
  );
  const [selectedRollover, setSelectedRollover] = useState<string[]>(() =>
    unfinishedToday.map((t) => t.id)
  );

  async function addFocusTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskDraft.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("tasks", {
      id: uid(),
      userId: profile.id,
      title: taskDraft.trim(),
      description: "",
      dueDate: todayIso,
      priority: "high",
      status: "todo",
      isTopThree: true,
      category: "personal_development",
      tags: [],
      subtasks: [],
      notes: "",
      createdAt: now,
      updatedAt: now,
    });
    setTaskDraft("");
  }

  async function finishMorning() {
    const now = new Date().toISOString();
    const moodMeta = MOOD_OPTIONS.find((m) => m.key === selectedMood) || MOOD_OPTIONS[1];
    await upsertItem("moodEntries", {
      ...todayMood,
      id: todayMood?.id ?? `mood-${todayIso}`,
      userId: profile.id,
      entryDate: todayIso,
      moodKey: moodMeta.key,
      moodLabel: moodMeta.ar,
      color: moodMeta.color,
      createdAt: todayMood?.createdAt || now,
      updatedAt: now,
    });

    const existingPlan = data.periodPlans.find((p) => p.planType === "daily" && p.periodKey === todayIso);
    await upsertItem("periodPlans", {
      id: existingPlan?.id || `plan-d-${todayIso}`,
      userId: profile.id,
      planType: "daily",
      periodKey: todayIso,
      priorities: existingPlan?.priorities || ["", "", ""],
      intentions: intention.trim() ? [intention.trim()] : existingPlan?.intentions || [],
      timeBlocks: existingPlan?.timeBlocks || [],
      mealNotes: existingPlan?.mealNotes || "",
      exerciseNotes: existingPlan?.exerciseNotes || "",
      spiritualGoals: existingPlan?.spiritualGoals || [],
      personalAppointment: existingPlan?.personalAppointment || "",
      budget: existingPlan?.budget || 0,
      currency: profile.preferredCurrency,
      reflection: existingPlan?.reflection || "",
      dailyNote: existingPlan?.dailyNote || "",
      createdAt: existingPlan?.createdAt || now,
      updatedAt: now,
    });

    await upsertItem("ritualLogs", {
      id: existingLog?.id || `ritual-${todayIso}`,
      userId: profile.id,
      entryDate: todayIso,
      morningDone: true,
      eveningDone: existingLog?.eveningDone || false,
      morningIntention: intention.trim(),
      eveningWin: existingLog?.eveningWin || "",
      rolledOverCount: existingLog?.rolledOverCount || 0,
      createdAt: existingLog?.createdAt || now,
      updatedAt: now,
    });

    notify("بداية صباحية هادئة ومرتّبة! يومك مبارك.");
    setStep(4);
  }

  async function finishEvening() {
    const now = new Date().toISOString();
    if (winText.trim() && saveToJar) {
      await upsertItem("achievements", {
        id: uid(),
        userId: profile.id,
        title: winText.trim(),
        achievedOn: todayIso,
        category: "personal",
        reflection: "سُجّل في طقس المساء",
        noteColor: "#F5E7C8",
        createdAt: now,
        updatedAt: now,
      });
    }
    if (gratitudeLine.trim()) {
      await upsertItem("gratitudeEntries", {
        id: uid(),
        userId: profile.id,
        entryDate: todayIso,
        period: "daily",
        items: [gratitudeLine.trim()],
        goodThing: winText.trim(),
        selfAppreciation: "",
        bestMoment: "",
        createdAt: now,
        updatedAt: now,
      });
    }

    let moved = 0;
    for (const task of unfinishedToday) {
      if (selectedRollover.includes(task.id)) {
        await upsertItem("tasks", { ...task, dueDate: tomorrowIso });
        moved++;
      }
    }

    await upsertItem("ritualLogs", {
      id: existingLog?.id || `ritual-${todayIso}`,
      userId: profile.id,
      entryDate: todayIso,
      morningDone: existingLog?.morningDone || false,
      eveningDone: true,
      morningIntention: existingLog?.morningIntention || "",
      eveningWin: winText.trim(),
      rolledOverCount: moved,
      createdAt: existingLog?.createdAt || now,
      updatedAt: now,
    });

    notify(
      moved > 0
        ? `أُغلق يومك بسلام ورُحّلت ${moved} مهام للغد.`
        : "أُغلق يومك بسلام. ليلة هانئة!"
    );
    setStep(4);
  }

  return (
    <div className="space-y-5 pb-6">
      <PageHeader
        title="طقس الصباح والمساء"
        subtitle={formatDateLocalized(todayIso, profile.preferredLanguage, { weekday: "long", day: "numeric", month: "long" })}
      />

      <Tabs
        items={[
          { key: "morning", label: "طقس الصباح" },
          { key: "evening", label: "إغلاق المساء" },
        ]}
        active={period}
        onChange={(k) => {
          setPeriod(k as "morning" | "evening");
          setStep(1);
        }}
      />

      <div className="flex justify-center">
        <StoryIllustration
          name={period === "morning" ? "cute-bunny-planner" : "cute-moon-sleep"}
          alt={period === "morning" ? "طقس الصباح" : "طقس المساء"}
          size="lg"
          className="h-36 w-36 rounded-3xl animate-float"
          priority
        />
      </div>

      {step <= 3 ? (
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={`h-1 flex-1 rounded-full transition-colors ${
                n <= step ? "bg-primary" : "bg-ink/10"
              }`}
            />
          ))}
        </div>
      ) : null}

      {step === 4 ? (
        <section className="paper-surface rounded-3xl border border-ink/8 p-7 text-center space-y-4">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/14 text-primary">
            {period === "morning" ? <Sun className="h-6 w-6" /> : <Moon className="h-6 w-6" />}
          </span>
          <h2 className="font-editorial text-2xl font-bold text-ink">
            {period === "morning" ? "يومك واضح وهادئ الآن" : "أحسنت — أغلقت يومك بلطف"}
          </h2>
          <p className="text-xs text-muted leading-relaxed">
            {period === "morning"
              ? "حُفظت نيتك وأولوياتك ومزاجك في مخطط اليوم."
              : "حُفظ إنجازك وامتنانك، وتستطيع الراحة ببال مطمئن."}
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[42px] items-center rounded-xl bg-primary px-5 text-xs font-semibold text-primary-text"
            >
              العودة لليوم
            </Link>
            <Button size="sm" variant="secondary" onClick={() => setStep(1)}>
              تعديل
            </Button>
          </div>
        </section>
      ) : period === "morning" ? (
        <section className="paper-surface rounded-3xl border border-ink/8 p-5 space-y-5">
          {step === 1 && (
            <div className="space-y-3">
              <p className="text-[11px] font-semibold text-primary">الخطوة 1 من 3 • النية</p>
              <h2 className="font-editorial text-2xl font-bold text-ink">بأي نية تبدأ يومك؟</h2>
              <Textarea
                value={intention}
                onChange={(e) => setIntention(e.target.value)}
                placeholder="مثال: الهدوء في عملي، إنجاز خطوة مهمة، والرفق بنفسي..."
                className="min-h-[110px]"
              />
              <Button className="w-full" onClick={() => setStep(2)}>التالي</Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3.5">
              <p className="text-[11px] font-semibold text-primary">الخطوة 2 من 3 • أهم 3 أولويات</p>
              <h2 className="font-editorial text-2xl font-bold text-ink">ما الذي يصنع فرقًا اليوم؟</h2>
              <form onSubmit={addFocusTask} className="flex gap-2">
                <Input
                  value={taskDraft}
                  onChange={(e) => setTaskDraft(e.target.value)}
                  placeholder="أضف أولوية لليوم..."
                />
                <Button type="submit" size="icon"><Plus className="h-4 w-4" /></Button>
              </form>
              <div className="divide-y divide-ink/8">
                {todayTasks.slice(0, 5).map((t) => (
                  <div key={t.id} className="py-2.5 flex items-center gap-2 text-sm">
                    <Sparkles className="h-3.5 w-3.5 text-accent shrink-0" />
                    <span className="truncate">{t.title}</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep(1)}>رجوع</Button>
                <Button className="flex-1" onClick={() => setStep(3)}>التالي</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <p className="text-[11px] font-semibold text-primary">الخطوة 3 من 3 • شعور الصباح</p>
              <h2 className="font-editorial text-2xl font-bold text-ink">كيف تشعرين الآن؟</h2>
              <div className="grid grid-cols-3 gap-2">
                {MOOD_OPTIONS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setSelectedMood(m.key)}
                    className={`flex flex-col items-center gap-1 rounded-2xl p-2.5 text-xs cursor-pointer ${
                      selectedMood === m.key ? "bg-surface ring-2 ring-ink" : "bg-surface-alt/70 text-muted"
                    }`}
                  >
                    <Sticker name={m.key} className="size-14"/>
                    <span>{m.ar}</span>
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep(2)}>رجوع</Button>
                <Button className="flex-1" onClick={finishMorning}>إتمام طقس الصباح</Button>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="paper-surface rounded-3xl border border-ink/8 p-5 space-y-5">
          {step === 1 && (
            <div className="space-y-3">
              <p className="text-[11px] font-semibold text-primary">الخطوة 1 من 3 • إنجاز اليوم</p>
              <h2 className="font-editorial text-2xl font-bold text-ink">ما الشيء الجميل الذي أنجزته اليوم؟</h2>
              <Textarea
                value={winText}
                onChange={(e) => setWinText(e.target.value)}
                placeholder="حتى خطوة صغيرة تستحق التقدير..."
                className="min-h-[100px]"
              />
              <label className="flex items-center gap-2 text-xs text-muted cursor-pointer">
                <input type="checkbox" checked={saveToJar} onChange={(e) => setSaveToJar(e.target.checked)} />
                أضِفه أيضًا كورقة جديدة داخل «جرة الإنجازات»
              </label>
              <Button className="w-full" onClick={() => setStep(2)}>التالي</Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="text-[11px] font-semibold text-primary">الخطوة 2 من 3 • امتنان سريع</p>
              <h2 className="font-editorial text-2xl font-bold text-ink">نعمة واحدة تمتنّ لها الليلة</h2>
              <Field label="سطر امتنان">
                <Input
                  value={gratitudeLine}
                  onChange={(e) => setGratitudeLine(e.target.value)}
                  placeholder="عافية، جلسة دافئة، خبر لطيف..."
                />
              </Field>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setStep(1)}>رجوع</Button>
                <Button className="flex-1" onClick={() => setStep(3)}>التالي</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3.5">
              <p className="text-[11px] font-semibold text-primary">الخطوة 3 من 3 • ترحيل المهام بلطف</p>
              <h2 className="font-editorial text-2xl font-bold text-ink">مهام لم تكتمل اليوم</h2>
              {unfinishedToday.length === 0 ? (
                <p className="text-xs text-muted py-2">رائع! لا توجد مهام غير مكتملة لهذا اليوم.</p>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-muted">اختر المهام التي تود نقلها إلى الغد ({tomorrowIso}):</p>
                  <div className="divide-y divide-ink/8">
                    {unfinishedToday.map((t) => {
                      const checked = selectedRollover.includes(t.id);
                      return (
                        <label key={t.id} className="flex items-center gap-2.5 py-2.5 text-sm cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedRollover(
                                checked ? selectedRollover.filter((id) => id !== t.id) : [...selectedRollover, t.id]
                              )
                            }
                          />
                          <span className="flex-1 truncate">{t.title}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-muted ltr:rotate-180" />
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <Button variant="outline" onClick={() => setStep(2)}>رجوع</Button>
                <Button className="flex-1" onClick={finishEvening}>
                  <Check className="h-4 w-4" />إغلاق اليوم بسلام
                </Button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
