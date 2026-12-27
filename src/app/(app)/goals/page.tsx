"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowUpLeft, CalendarDays, ChevronDown, ChevronLeft, Plus, Sparkles } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, PageHeader, ProgressBar } from "@/components/ui/Primitives";
import { Sticker, diaryImage, AREA_STICKERS } from "@/components/ui/DiaryArt";
import {
  GoalComposerSheet,
  INSPIRATIONS,
  type GoalDraftPayload,
  type GoalInspiration,
} from "@/components/goals/GoalComposerSheet";
import { triggerCelebration } from "@/components/ui/CelebrationHost";
import { LIFE_AREAS } from "@/lib/constants";
import { formatDateLocalized } from "@/lib/domain/dates";
import { averageGoalProgress, calculateGoalProgress } from "@/lib/domain/goals";
import { uid } from "@/lib/utils";
import type { Goal } from "@/types/models";
import styles from "./goals.module.css";

const STATUS_AR: Record<Goal["status"], string> = {
  draft: "مسودة",
  active: "نشط",
  paused: "متوقف مؤقتًا",
  completed: "مكتمل",
  archived: "مؤرشف",
  abandoned: "تخلّيت عنه",
};

function GoalCard({ goal, progress }: { goal: Goal; progress: number }) {
  const area = LIFE_AREAS.find((a) => a.key === goal.category);
  const nextStep = goal.milestones.find((m) => !m.completed)?.title || goal.firstStep;
  const completed = progress === 100;
  const note = completed ? goal.personalReward : nextStep;
  const deadline = goal.deadline && /^\d{4}-\d{2}-\d{2}/.test(goal.deadline) ? goal.deadline : null;

  return (
    <Link
      href={`/goals/${goal.id}`}
      className={styles.card}
    >
      <div className="flex items-center gap-3">
        <Sticker name={AREA_STICKERS[goal.category] || "target"} className="size-13" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 text-xs font-semibold text-muted">
            <span className={styles.category}>{area?.ar || goal.category}</span>
            <span>{STATUS_AR[goal.status]}</span>
          </div>
          <h3 className="font-editorial mt-1 text-[21px] leading-snug font-bold">{goal.title}</h3>
        </div>
        <ChevronLeft size={18} className="shrink-0 text-muted ltr:rotate-180" aria-hidden />
      </div>
      {goal.whyItMatters && (
        <p className="line-clamp-2 text-[13px] leading-relaxed text-muted">{goal.whyItMatters}</p>
      )}
      <div className="mt-auto">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <bdi dir="ltr" className="text-lg font-bold tabular-nums">{progress}%</bdi>
          {deadline && (
            <time dateTime={deadline} className="flex items-center gap-1.5 text-xs text-muted">
              <CalendarDays size={15} aria-hidden />
              {formatDateLocalized(deadline, "ar", { day: "numeric", month: "long", year: "numeric" })}
            </time>
          )}
        </div>
        <ProgressBar value={progress} label={`تقدّم ${goal.title}`} className="h-2" />
        {note && (
          <p className={styles.step}>
            <strong>{completed ? "مكافأتي" : "خطوتي التالية"}</strong>{" "}
            {note}
          </p>
        )}
      </div>
    </Link>
  );
}

export default function GoalsPage() {
  const { profile, data, upsertItem, notify } = useApp();
  const [filterCat, setFilterCat] = useState("all");
  const [composer, setComposer] = useState<{ inspiration?: GoalInspiration } | null>(null);
  const year = profile.activeYear || 2027;
  const hasGoals = data.goals.length > 0;
  const goals = data.goals.filter((g) => filterCat === "all" || g.category === filterCat);
  const activeCount = data.goals.filter((g) => g.status === "active").length;
  const completedCount = data.goals.filter((g) => g.status === "completed").length;
  const tasks = data.tasks.filter((t) => !t.deletedAt);
  const progress = averageGoalProgress(data.goals, tasks);

  async function handleCreate(draft: GoalDraftPayload) {
    const now = new Date().toISOString();
    await upsertItem("goals", {
      id: uid(),
      userId: profile.id,
      year,
      quarter: draft.quarter,
      category: draft.category,
      title: draft.title,
      description: draft.description,
      motivation: "",
      whyItMatters: draft.whyItMatters,
      firstStep: draft.firstStep,
      deadline: draft.deadline,
      priority: "medium",
      status: "active",
      measurementType: draft.measurementType,
      currentValue: draft.currentValue,
      targetValue: draft.targetValue,
      unit: draft.unit,
      currency: draft.currency,
      autoProgress: draft.measurementType === "percentage" || draft.measurementType === "milestones",
      expectedObstacles: "",
      requiredResources: "",
      successCriteria: "",
      personalReward: draft.personalReward,
      coverColor: draft.coverColor,
      reflectionNotes: "",
      milestones: [],
      createdAt: now,
      updatedAt: now,
    });
    triggerCelebration(draft.coverColor);
    if (filterCat !== draft.category) setFilterCat("all");
    notify(`أُضيف هدفك الجديد إلى رحلة ${year}.`);
  }

  const addGoal = (
    <Button onClick={() => setComposer({})} className="font-bold">
      <Plus size={18} aria-hidden />
      {hasGoals ? "هدف جديد" : "إضافة أول هدف"}
    </Button>
  );

  return (
    <div className="space-y-5 pb-4">
      <PageHeader title="أهدافي" action={hasGoals && addGoal} />

      <section className={styles.banner}>
        <img className={styles.scene} src={diaryImage("summit")} alt="" width="410" height="410" />
        <div className={styles.copy}>
          <p className="text-sm font-bold text-primary">رحلتي في {year}</p>
          {hasGoals ? (
            <>
              <h2 className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold sm:text-lg">
                <bdi dir="ltr" className="text-3xl font-bold tabular-nums">{progress}%</bdi>
                متوسط التقدّم
              </h2>
              <ProgressBar value={progress} label="متوسط تقدّم الأهداف النشطة والمكتملة" className="h-2" />
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
                <span>نشطة <b>{activeCount}</b></span>
                <span>مكتملة <b>{completedCount}</b></span>
              </div>
            </>
          ) : (
            <>
              <h2 className="font-editorial text-[21px] leading-snug font-bold min-[360px]:text-2xl sm:text-3xl">ما أول هدف تحلمين به؟</h2>
              <p className="text-[13px] leading-relaxed text-muted">اختاري هدفًا وقسّميه إلى خطوات صغيرة.</p>
              <div className="mt-1">{addGoal}</div>
            </>
          )}
        </div>
      </section>

      {!hasGoals ? (
        <section>
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Sparkles size={18} className="text-primary" aria-hidden />
            أفكار للبداية
          </h2>
          <p className="mt-1 text-[13px] text-muted">اختاري فكرة وعدّليها بما يناسبك.</p>
          <div className={styles.ideas}>
            {INSPIRATIONS.slice(0, 4).map((idea) => (
              <button
                key={idea.category}
                type="button"
                className={styles.idea}
                onClick={() => setComposer({ inspiration: idea })}
              >
                <Sticker name={AREA_STICKERS[idea.category]} className="size-15" />
                <ArrowUpLeft size={17} className="text-muted ltr:-scale-x-100" aria-hidden />
                <span>{idea.label}</span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">
              قائمة الأهداف <span className="text-sm text-muted" aria-live="polite">({goals.length})</span>
            </h2>
            <label className={styles.filter}>
              <select aria-label="تصفية حسب المجال" value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
                <option value="all">كل المجالات</option>
                {LIFE_AREAS.map((area) => (
                  <option key={area.key} value={area.key}>{area.ar}</option>
                ))}
              </select>
              <ChevronDown size={16} className="pointer-events-none absolute end-3" aria-hidden />
            </label>
          </div>

          {goals.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <Sticker name={AREA_STICKERS[filterCat]} className="size-16" />
              <p>لا توجد أهداف في هذا المجال بعد.</p>
              <Button variant="secondary" onClick={() => setFilterCat("all")}>عرض كل الأهداف</Button>
            </div>
          ) : (
            <div className={styles.cards}>
              {goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  progress={calculateGoalProgress(goal, tasks.filter((t) => t.goalId === goal.id))}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <GoalComposerSheet
        open={composer !== null}
        onClose={() => setComposer(null)}
        inspiration={composer?.inspiration}
        initialCategory={filterCat === "all" ? undefined : filterCat}
        activeYear={year}
        defaultCurrency={profile.preferredCurrency}
        onCreate={handleCreate}
      />
    </div>
  );
}
