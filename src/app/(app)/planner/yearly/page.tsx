"use client";
import {useLabel} from "@/i18n/labels";
import { Decoration } from "@/components/planner/FolioPage";
import { occurrences, scenes, tints } from "@/lib/domain/planner";
import { usePlanDate } from "@/components/planner/PlanDate";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Hourglass, Plus, Sparkles, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Field, Input, ProgressBar, SectionHeader, Textarea } from "@/components/ui/Primitives";
import { Keepsake, diaryImage } from "@/components/ui/DiaryArt";
import { triggerCelebration } from "@/components/ui/CelebrationHost";
import { formatMonthName, getYearProgress, toISODate } from "@/lib/domain/dates";
import { calculateGoalProgress } from "@/lib/domain/goals";
import { getCountdownStatus, getUpcomingHolidays } from "@/lib/domain/holidays2027";
import { uid } from "@/lib/utils";
import type { PlannerYear } from "@/types/models";

export default function YearlyPlannerPage() {
  const tr=useLabel();
  const { profile, data, updateProfile, upsertItem, notify } = useApp();
  const [date,setDate] = usePlanDate();
  const year = Number(date.slice(0,4));
  const todayIso = toISODate(new Date(), profile.timezone);
  const yearProg = getYearProgress(year, todayIso);
  const existing = data.plannerYears.find((p) => p.year === year);

  const emptyYear: PlannerYear = useMemo(
    () =>
      existing ?? {
        id: `year-${year}`,
        userId: profile.id,
        year,
        wordOfYear: profile.wordOfTheYear || "",
        visionStatement: "",
        selectedAreas: [],
        whoAmIToday: { feeling: "", proudOf: "", difficult: "", wantToChange: "", mattersMost: "" },
        whoIWantToBecome: "",
        intentions: [],
        values: [],
        leavingBehind: [],
        welcoming: [],
        bucketList: [],
        wishes27: [],
        annualBudget: 0,
        budgetCurrency: profile.preferredCurrency,
        readingGoalBooks: 12,
        spiritualGoals: [],
        annualReflection: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    [existing, year, profile.id, profile.wordOfTheYear, profile.preferredCurrency]
  );

  const [wishText, setWishText] = useState("");
  const [bucketText, setBucketText] = useState("");
  const [spiritualText, setSpiritualText] = useState("");

  async function savePatch(patch: Partial<PlannerYear>) {
    await upsertItem("plannerYears", { ...emptyYear, ...patch, updatedAt: new Date().toISOString() });
  }

  async function switchYear(targetYear: number) {
    setDate(targetYear+"-01-01");
    await updateProfile({ activeYear: targetYear });
    notify(`تم التبديل إلى مخطط عام ${targetYear}.`);
  }

  const yearEvents = useMemo(() => occurrences(data.calendarEvents,year+"-01-01",year+"-12-31"),[year,data.calendarEvents]);
  const yearGoals = data.goals.filter((g) => g.year === year);
  const completedBooks = data.books.filter((b) => b.status === "completed").length;
  const upcomingHolidays = year === 2027 ? getUpcomingHolidays(todayIso, 5) : [];

  return (
    <div className="space-y-6 pb-8">
      {/* Year Switcher Pills */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {[2026, 2027, 2028, 2029, 2030].map((y) => (
            <button
              key={y}
              type="button"
              onClick={() => switchYear(y)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold tabular-nums transition-all cursor-pointer ${
                y === year
                  ? "bg-primary text-primary-text shadow-xs"
                  : "bg-surface border border-ink/8 text-muted hover:text-ink"
              }`}
            >
              {y}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            upsertItem("plannerYears", emptyYear).then(() => notify(`حُفظت خطة ${year}.`))
          }
        >
          حفظ
        </Button>
      </div>

      <Link className="album-link" href={"/my-year?year="+year}><Keepsake scene={data.folioPages.find(p=>p.id==="cover-"+year)?.scene||"wishes"} sticker="bow"/><div>{tr("غلافي وحكاية عامي")}<small>{tr("بينغو · لحظات سعيدة · الاستعداد للعام القادم")}</small></div></Link>
      <section className="year-cover">
        <div className="space-y-1.5 min-w-0 flex-1">
          <p className="text-[11px] font-bold text-primary">
            {profile.wordOfTheYear ? `كلمة العام: «${profile.wordOfTheYear}»` : "مخططك السنوي الشامل"}
          </p>
          <h1 className="font-editorial text-[28px] font-bold text-ink leading-tight">
            عام {year}
          </h1>
          <p className="text-xs text-ink/75">
            {yearProg.status === "upcoming"
              ? `باقٍ ${yearProg.daysUntilStart} أيام على انطلاق ${year}`
              : yearProg.status === "past"
                ? `اكتمل عام ${year} (${yearProg.totalDays} يومًا)`
                : `اليوم ${yearProg.dayOfYear} من ${yearProg.totalDays} · ${yearProg.percentCompleted}%`}
          </p>
          {yearProg.status !== "upcoming" ? (
            <ProgressBar value={yearProg.percentCompleted} />
          ) : null}
        </div>
        <Keepsake scene="summit" sticker="trophy"/>
      </section>

      {upcomingHolidays.length>0&&<section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <SectionHeader title="محطات ومناسبات 2027 القادمة" withDot />
          <Link href="/countdowns" className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">
            <Hourglass className="h-3.5 w-3.5" />
            <span>كل العدّادات ←</span>
          </Link>
        </div>
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {upcomingHolidays.map((h) => {
            const st = getCountdownStatus(h.date, todayIso);
            return (
              <Link
                key={h.id}
                href="/countdowns"
                className="shrink-0 w-44 rounded-2xl border border-ink/7 p-3 space-y-1.5 bg-surface-alt"
              >
                <span className="inline-block rounded-full px-2 py-0.5 text-[10px] font-bold bg-primary text-primary-text">
                  {st.labelAr}
                </span>
                <p className="text-xs font-bold text-ink leading-snug line-clamp-2">{h.titleAr}</p>
                <p className="text-[10px] text-muted tabular-nums">{h.date}</p>
              </Link>
            );
          })}
        </div>
      </section>}

      {/* 12-Month Grid */}
      <section className="space-y-2.5">
        <SectionHeader title={tr("أشهر")+" "+year} withDot />
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => {
            const prefix = `${year}-${String(m).padStart(2, "0")}`;
            const tasksCount = data.tasks.filter((t) => !t.deletedAt && t.dueDate?.startsWith(prefix)).length;
            const tint = data.folioPages.find(p => p.id === "monthly-" + prefix)?.tint || tints[m - 1];
            const eventsCount = yearEvents.filter((e) => e.startAt.startsWith(prefix)).length;
            return (
              <Link
                key={m}
                href={`/planner/monthly?date=${prefix}-01`}
                className="month-ticket transition-transform active:scale-95"
                style={{ "--month-tint": tint } as React.CSSProperties}
              >
                <img src={diaryImage(scenes[m - 1])} alt="" loading="lazy" />
                <p className="text-xs font-extrabold">
                  {formatMonthName(m, profile.preferredLanguage)}
                </p>
                <p className="mt-1 text-[10px] tabular-nums">
                  {tasksCount} {tr("مهمة")} · {eventsCount} {tr("موعد")}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Main Yearly Goals */}
      <section className="alive-card bg-surface space-y-3">
        <div className="flex items-center justify-between">
          <SectionHeader title={`أهداف ${year} الرئيسية`} withDot />
          <Link href="/goals" className="text-xs font-bold text-primary hover:underline">
            إدارة الأهداف ←
          </Link>
        </div>
        {yearGoals.length === 0 ? (
          <p className="text-xs text-muted">لم تضف أهدافًا لعام {year} بعد.</p>
        ) : (
          <div className="space-y-2.5">
            {yearGoals.map((g) => {
              const pct = calculateGoalProgress(g, data.tasks.filter((t) => t.goalId === g.id));
              return (
                <Link
                  key={g.id}
                  href={`/goals/${g.id}`}
                  className="block rounded-2xl bg-bg p-3 border border-ink/7 hover:border-primary"
                >
                  <div className="flex justify-between text-sm font-bold mb-1.5">
                    <span className="truncate">{g.title}</span>
                    <span className="text-primary tabular-nums">{pct}%</span>
                  </div>
                  <ProgressBar value={pct} />
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Budget + Reading Side by Side */}
      <div className="grid grid-cols-2 gap-3">
        <div className="alive-card space-y-2.5 bg-surface-alt">
          <h2 className="text-xs font-extrabold text-primary">{tr("الميزانية السنوية")}</h2>
          <Field label={`الهدف (${emptyYear.budgetCurrency})`}>
            <Input
              type="number"
              min="0"
              value={emptyYear.annualBudget}
              onChange={(e) => savePatch({ annualBudget: Number(e.target.value) || 0 })}
              className="bg-surface text-xs min-h-[38px]"
            />
          </Field>
        </div>
        <div className="alive-card space-y-2.5 bg-surface-alt">
          <h2 className="text-xs font-extrabold text-primary">{tr("هدف القراءة")}</h2>
          <Field label="عدد الكتب">
            <Input
              type="number"
              min="1"
              value={emptyYear.readingGoalBooks}
              onChange={(e) => savePatch({ readingGoalBooks: Number(e.target.value) || 1 })}
              className="bg-surface text-xs min-h-[38px]"
            />
          </Field>
          <p className="text-[11px] text-ink/75 tabular-nums">
            المكتمل: {completedBooks} / {emptyYear.readingGoalBooks}
          </p>
          <ProgressBar value={(completedBooks / Math.max(1, emptyYear.readingGoalBooks)) * 100} />
        </div>
      </div>

      {/* 27 Wishes for 2027 */}
      <section className="alive-card space-y-3 bg-surface-alt">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-primary inline-flex items-center gap-1.5">
            <Sparkles className="h-4 w-4" />
            <span>27 أمنية لعام {year}</span>
          </h2>
          <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-bold text-primary tabular-nums">
            {emptyYear.wishes27.length} / 27
          </span>
        </div>
        <div className="flex gap-2">
          <Input
            value={wishText}
            onChange={(e) => setWishText(e.target.value)}
            placeholder="أضيفي أمنية لهذا العام…"
            className="bg-surface"
            onKeyDown={(e) => {
              if (e.key === "Enter" && wishText.trim()) {
                savePatch({ wishes27: [...emptyYear.wishes27, { id: uid(), text: wishText.trim(), done: false }] });
                setWishText("");
                triggerCelebration();
              }
            }}
          />
          <Button
            onClick={() => {
              if (!wishText.trim()) return;
              savePatch({ wishes27: [...emptyYear.wishes27, { id: uid(), text: wishText.trim(), done: false }] });
              setWishText("");
              triggerCelebration();
            }}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="space-y-1.5">
          {emptyYear.wishes27.map((w, idx) => (
            <div key={w.id} className="flex items-center gap-2 rounded-2xl bg-surface px-3 py-2.5 text-sm">
              <button
                type="button"
                onClick={() => {
                  if (!w.done) triggerCelebration();
                  savePatch({
                    wishes27: emptyYear.wishes27.map((x) => (x.id === w.id ? { ...x, done: !x.done } : x)),
                  });
                }}
                className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
                  w.done ? "bg-primary border-primary text-primary-text" : "border-ink/25"
                }`}
              >
                {w.done ? <Check className="h-3 w-3" /> : null}
              </button>
              <span className="text-xs text-muted w-6 tabular-nums">{idx + 1}.</span>
              <span className={`flex-1 ${w.done ? "line-through text-muted" : "text-ink"}`}>{w.text}</span>
              <button
                type="button"
                onClick={() => savePatch({ wishes27: emptyYear.wishes27.filter((x) => x.id !== w.id) })}
                aria-label="حذف"
                className="text-muted/50 hover:text-danger cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Bucket List & Spiritual Goals */}
      <div className="grid gap-4">
        <section className="alive-card bg-surface space-y-3">
          <SectionHeader title="قائمة التجارب (Bucket List)" withDot />
          <div className="flex gap-2">
            <Input value={bucketText} onChange={(e) => setBucketText(e.target.value)} placeholder="تجربة أو مكان جديد تتمنى زيارته…" />
            <Button
              onClick={() => {
                if (!bucketText.trim()) return;
                savePatch({ bucketList: [...emptyYear.bucketList, { id: uid(), text: bucketText.trim(), done: false }] });
                setBucketText("");
              }}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          {emptyYear.bucketList.map((b) => (
            <label key={b.id} className="flex items-center gap-2.5 text-sm py-1 cursor-pointer">
              <input
                type="checkbox"
                checked={b.done}
                onChange={() =>
                  savePatch({
                    bucketList: emptyYear.bucketList.map((x) => (x.id === b.id ? { ...x, done: !x.done } : x)),
                  })
                }
              />
              <span className={`flex-1 ${b.done ? "line-through text-muted" : "text-ink"}`}>{b.text}</span>
            </label>
          ))}
        </section>

        <section className="alive-card space-y-3 bg-surface-alt">
          <SectionHeader title="الأهداف الروحية السنوية" withDot />
          <div className="flex gap-2">
            <Input value={spiritualText} onChange={(e) => setSpiritualText(e.target.value)} placeholder="نية أو هدف روحي…" className="bg-surface" />
            <Button
              onClick={() => {
                if (!spiritualText.trim()) return;
                savePatch({ spiritualGoals: [...emptyYear.spiritualGoals, { id: uid(), text: spiritualText.trim(), done: false }] });
                setSpiritualText("");
              }}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          {emptyYear.spiritualGoals.map((s) => (
            <label key={s.id} className="flex items-center gap-2.5 text-sm py-1 cursor-pointer">
              <input
                type="checkbox"
                checked={s.done}
                onChange={() =>
                  savePatch({
                    spiritualGoals: emptyYear.spiritualGoals.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)),
                  })
                }
              />
              <span className={`flex-1 ${s.done ? "line-through text-muted" : "text-ink"}`}>{s.text}</span>
            </label>
          ))}
        </section>
      </div>

      {/* Annual Reflection */}
      <section className="alive-card bg-surface space-y-3">
        <SectionHeader title={`تأمل نهاية عام ${year}`} withDot />
        <Textarea
          value={emptyYear.annualReflection}
          onChange={(e) => savePatch({ annualReflection: e.target.value })}
          placeholder={`أهم ما تعلمته وأمتن له في ${year}…`}
          className="min-h-[130px]"
        />
      </section>
      <Decoration id={"yearly-"+year}/>
    </div>
  );
}
