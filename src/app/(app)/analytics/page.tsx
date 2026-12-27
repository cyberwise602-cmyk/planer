"use client";

import React from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Card, EmptyState, PageHeader, ProgressBar } from "@/components/ui/Primitives";
import { WheelOfLifeRadar } from "@/components/ui/Charts";
import { LIFE_AREAS, MOOD_OPTIONS } from "@/lib/constants";
import { averageGoalProgress } from "@/lib/domain/goals";
import { calculateHabitStats } from "@/lib/domain/habits";
import { computeProductivityProgress } from "@/lib/domain/gamification";
import { summarizeTransactionsByCurrency } from "@/lib/domain/finance";
import { toISODate } from "@/lib/domain/dates";

export default function AnalyticsPage() {
  const { profile, preferences, data } = useApp();
  const todayIso = toISODate();
  const activeTasks = data.tasks.filter((t) => !t.deletedAt);
  const doneTasks = activeTasks.filter((t) => t.status === "completed").length;
  const taskRate = activeTasks.length > 0 ? Math.round((doneTasks / activeTasks.length) * 100) : 0;
  const avgGoal = averageGoalProgress(data.goals, data.tasks);
  const focusHours = Number((data.focusSessions.reduce((s, f) => s + f.actualMinutes, 0) / 60).toFixed(1));
  const booksDone = data.books.filter((b) => b.status === "completed").length;

  const finSummary = summarizeTransactionsByCurrency(data.transactions, profile.preferredCurrency, todayIso.slice(0, 7));

  const habitData = data.habits
    .filter((h) => !h.isArchived)
    .slice(0, 6)
    .map((h) => ({
      name: h.title.length > 12 ? `${h.title.slice(0, 12)}…` : h.title,
      pct: calculateHabitStats(h, data.habitEntries, todayIso).consistency30Pct,
    }));

  const moodChartData = MOOD_OPTIONS.map((m) => ({
    name: m.ar,
    count: data.moodEntries.filter((e) => e.moodKey === m.key).length,
  })).filter((m) => m.count > 0);

  const latestAssessment = data.lifeAssessments[0];
  const wheelItems = latestAssessment
    ? Object.entries(latestAssessment.scores).map(([k, v]) => ({
        label: LIFE_AREAS.find((a) => a.key === k)?.ar || k,
        value: Number(v) || 0,
        color: LIFE_AREAS.find((a) => a.key === k)?.color,
      }))
    : [];

  const gamification = computeProductivityProgress({
    tasks: data.tasks,
    goals: data.goals,
    reviews: data.reviews,
    books: data.books,
    savingsGoals: data.savingsGoals,
  });

  const hasAnyData =
    activeTasks.length > 0 || data.goals.length > 0 || data.habits.length > 0 || data.moodEntries.length > 0;

  return (
    <div className="space-y-4">
      <PageHeader title="التحليلات والرؤى" subtitle="تقارير حقيقية محسوبة فقط من بياناتك المسجلة — دون أي أرقام مصطنعة." />

      <div className="grid grid-cols-2 gap-2.5">
        <Card className="p-3.5 text-center">
          <p className="text-2xl font-bold text-primary">{taskRate}%</p>
          <p className="text-[11px] text-muted">إنجاز المهام ({doneTasks}/{activeTasks.length})</p>
        </Card>
        <Card className="p-3.5 text-center">
          <p className="text-2xl font-bold text-primary">{avgGoal}%</p>
          <p className="text-[11px] text-muted">متوسط تقدم الأهداف</p>
        </Card>
        <Card className="p-3.5 text-center">
          <p className="text-2xl font-bold text-ink">{focusHours}</p>
          <p className="text-[11px] text-muted">ساعات التركيز</p>
        </Card>
        <Card className="p-3.5 text-center">
          <p className="text-2xl font-bold text-ink">{booksDone}</p>
          <p className="text-[11px] text-muted">كتب مكتملة</p>
        </Card>
      </div>

      {!hasAnyData ? (
        <EmptyState
          title="لا توجد بيانات كافية لعرض الرسوم البيانية بعد"
          description="عند إضافة مهامك وعاداتك وتقييماتك ستظهر هنا تقاريرك الحقيقية تلقائيًا."
        />
      ) : (
        <div className="grid gap-4">
          {habitData.length > 0 ? (
            <Card className="space-y-3">
              <h2 className="text-sm font-bold text-ink">استمرارية العادات (آخر 30 يومًا %)</h2>
              <div className="h-56 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={habitData}>
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis domain={[0, 100]} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="pct" fill="var(--primary)" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          ) : null}

          {moodChartData.length > 0 ? (
            <Card className="space-y-3">
              <h2 className="text-sm font-bold text-ink">توزيع المزاج المسجل (وصفي فقط)</h2>
              <div className="h-56 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={moodChartData}>
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis allowDecimals={false} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="count" fill="var(--accent)" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          ) : null}

          {wheelItems.length >= 3 ? (
            <Card className="space-y-3">
              <h2 className="text-sm font-bold text-ink">عجلة الحياة ({latestAssessment?.periodLabel})</h2>
              <WheelOfLifeRadar items={wheelItems} size={260} />
            </Card>
          ) : null}

          <Card className="space-y-2.5">
            <h2 className="text-sm font-bold text-ink">ملخص مالي ({profile.preferredCurrency} — هذا الشهر)</h2>
            <p className="text-xs text-muted">الدخل: {finSummary.income} • المصاريف: {finSummary.expenses} • الصافي: {finSummary.balance}</p>
            {finSummary.byCategory.map((c) => (
              <div key={c.category} className="space-y-1">
                <div className="flex justify-between text-xs"><span>{c.category}</span><span>{c.amount} {profile.preferredCurrency}</span></div>
                <ProgressBar value={c.pct} />
              </div>
            ))}
          </Card>
        </div>
      )}

      {preferences.gamificationEnabled ? (
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-ink flex items-center gap-2"><Award className="h-4 w-4 text-accent" />التحفيز الاختياري (المستوى {gamification.level})</h2>
            <Badge tone="accent">{gamification.xp} XP</Badge>
          </div>
          <p className="text-[11px] text-muted">يقتصر فقط على الإنجاز والتعلم والمراجعة — ولا تُمنح نقاط للعبادات أو الصحة أو المشاعر.</p>
          <ProgressBar value={(gamification.currentLevelXp / gamification.nextLevelXp) * 100} color="var(--accent)" />
          <div className="flex flex-wrap gap-2">
            {gamification.badges.map((b) => (
              <Badge key={b.id} tone={b.unlocked ? "success" : "neutral"}>
                {b.unlocked ? "✓ " : ""}{b.labelAr}
              </Badge>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
