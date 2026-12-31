"use client";
import {useLabel} from "@/i18n/labels";
import { occurrences } from "@/lib/domain/planner";
import { addDays as shiftDate } from "@/lib/domain/dates";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft, CalendarPlus, Sprout, BellRing, Check, Heart,
  Eye,
  EyeOff,
  Plus,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button } from "@/components/ui/Primitives";
import { Sticker, diaryImage } from "@/components/ui/DiaryArt";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { triggerCelebration } from "@/components/ui/CelebrationHost";
import { DEFAULT_DASHBOARD_WIDGETS, MOOD_OPTIONS, ORIGINAL_QUOTES } from "@/lib/constants";
import { getWeekDates, getWeekStart, formatDateLocalized, getHijriDate, getYearProgress, toISODate } from "@/lib/domain/dates";
import { averageGoalProgress } from "@/lib/domain/goals";
import { calculateHabitStats } from "@/lib/domain/habits";
import { calculatePrayerTimes, getNextPrayerInfo } from "@/lib/domain/prayer";
import { getCountdownStatus } from "@/lib/domain/holidays2027";
import { useTimeline } from "@/components/reminders/useTimeline";
import { formatMinutesUntilAr, getReminderSchedule } from "@/lib/domain/reminders";
import { uid } from "@/lib/utils";

export default function DashboardPage() {
  const tr=useLabel();
  const {
    profile,
    preferences,
    data,
    hydrated,
    updatePreferences,
    upsertItem,
    openQuickAdd,
    loadDemoData,
    notify,
  } = useApp();

  const timeline = useTimeline(7);
  const [expandedMoods, setExpandedMoods] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [inlineTask, setInlineTask] = useState("");
  const todayIso = toISODate(new Date(), profile.timezone);
  const loc = profile.preferredLanguage || "ar";
  const yearProg = getYearProgress(profile.activeYear || 2027, todayIso);
  const hijriStr = profile.showHijri ? getHijriDate(todayIso, loc, profile.hijriOffsetDays) : "";

  const hour = Number(new Intl.DateTimeFormat("en-GB",{hour:"numeric",hourCycle:"h23",timeZone:profile.timezone}).format());
  const greeting = hour < 12 ? "صباح الخير" : "مساء الخير";
  const name = profile.fullName.trim().split(/\s+/)[0];
  const week = getWeekDates(getWeekStart(todayIso,profile.firstDayOfWeek));
  const enabled = preferences.enabledModules;
  const cityLabel = profile.city === "Algiers" ? "الجزائر العاصمة" : profile.city;

  const todayTasks = data.tasks.filter((t) => !t.deletedAt && t.dueDate === todayIso && t.status !== "archived");
  const topThree = todayTasks.filter(t=>t.isTopThree).slice(0,3);
  const focusTasks = [...topThree,...todayTasks.filter(t=>!t.isTopThree)].slice(0, 3);
  const goalsPct = averageGoalProgress(data.goals, data.tasks);

  const upcomingEvents = React.useMemo(()=>occurrences(data.calendarEvents,todayIso,shiftDate(todayIso,366)),[data.calendarEvents,todayIso])
    .filter((e) => e.startAt.slice(0, 10) >= todayIso)
    .sort((a, b) => a.startAt.localeCompare(b.startAt))
    .slice(0, 4);

  const activeHabits = data.habits.filter((h) => !h.isArchived).slice(0, 5);
  const todayMood = data.moodEntries.find((m) => m.entryDate === todayIso);
  const todayWaterMl = data.waterEntries
    .filter((w) => w.entryDate === todayIso)
    .reduce((sum, w) => sum + w.amountMl, 0);
  const waterPct = Math.min(100, Math.round((todayWaterMl / Math.max(1, preferences.waterTargetMl)) * 100));

  const prayerTimes = useMemo(() => {
    try {
      return calculatePrayerTimes(
        todayIso,
        profile.latitude,
        profile.longitude,
        profile.timezone,
        preferences.prayerSettings
      );
    } catch {
      return null;
    }
  }, [todayIso, profile.latitude, profile.longitude, profile.timezone, preferences.prayerSettings]);

  const dailyQuote = ORIGINAL_QUOTES[new Date().getDate() % ORIGINAL_QUOTES.length];
  const widgets = [...(preferences.dashboardLayout?.length ? preferences.dashboardLayout : DEFAULT_DASHBOARD_WIDGETS)].sort(
    (a, b) => a.order - b.order
  );

  async function toggleTask(taskId: string) {
    const t = data.tasks.find((x) => x.id === taskId);
    if (!t) return;
    const completed = t.status !== "completed";
    if (completed) {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(16);
      triggerCelebration();
    }
    await upsertItem("tasks", {
      ...t,
      status: completed ? "completed" : "todo",
      completedAt: completed ? new Date().toISOString() : undefined,
    });
  }

  async function toggleHabitToday(habitId: string) {
    const h = data.habits.find((x) => x.id === habitId);
    if (!h) return;
    const existing = data.habitEntries.find((e) => e.habitId === habitId && e.entryDate === todayIso);
    const now = new Date().toISOString();
    const nextDone = existing?.status !== "completed";
    if (nextDone) {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(16);
      triggerCelebration(h.color || "#3E6250");
    }
    await upsertItem("habitEntries", {
      id: existing?.id || `he-${habitId}-${todayIso}`,
      userId: profile.id,
      habitId,
      entryDate: todayIso,
      status: nextDone ? "completed" : "skipped",
      value: nextDone ? h.targetCount : 0,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
  }

  async function quickStartHabit(title: string, color: string) {
    const now = new Date().toISOString();
    await upsertItem("habits", {
      id: uid(),
      userId: profile.id,
      title,
      description: "",
      category: "personal_development",
      habitKind: "positive",
      frequency: "daily",
      targetDays: [0, 1, 2, 3, 4, 5, 6],
      targetCount: 1,
      difficulty: "easy",
      restDays: [],
      color,
      icon: "check",
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    });
    triggerCelebration(color);
    notify(`أُضيفت عادة «${title}» ليومك!`);
  }

  async function addInlineTask(e: React.FormEvent) {
    e.preventDefault();
    if (!inlineTask.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("tasks", {
      id: uid(),
      userId: profile.id,
      title: inlineTask.trim(),
      description: "",
      dueDate: todayIso,
      priority: "medium",
      status: "todo",
      isTopThree: true,
      category: "personal_development",
      tags: [],
      subtasks: [],
      notes: "",
      createdAt: now,
      updatedAt: now,
    });
    setInlineTask("");
    notify("أُضيفت إلى تركيز اليوم.");
  }

  async function addWater() {
    const now = new Date().toISOString();
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(14);
    triggerCelebration();
    await upsertItem("waterEntries", {
      id: uid(),
      userId: profile.id,
      entryDate: todayIso,
      amountMl: preferences.waterServingMl,
      dailyTargetMl: preferences.waterTargetMl,
      createdAt: now,
      updatedAt: now,
    });
    notify(`انتعاش! +${preferences.waterServingMl} مل ماء`);
  }

  const doneTodayTasks = todayTasks.filter((t) => t.status === "completed").length;
  const doneHabitsToday = activeHabits.filter((h) => calculateHabitStats(h, data.habitEntries, todayIso).completedToday).length;
  const waterGlassesTarget = Math.min(8, Math.max(4, Math.round(preferences.waterTargetMl / Math.max(100, preferences.waterServingMl))));
  const waterGlassesDone = Math.min(waterGlassesTarget, Math.floor(todayWaterMl / Math.max(100, preferences.waterServingMl)));

  const isEvening = hour >= 16;
  const doneRitual = data.ritualLogs.some(r => r.entryDate === todayIso && (isEvening ? r.eveningDone : r.morningDone));
  const shortcuts = [
    { show: enabled.tasks, href: "/tasks", art: "planner", title: "مهامي", value: todayTasks.length ? `${doneTodayTasks}/${todayTasks.length}` : "" },
    { show: enabled.habits, href: "/habits", art: "tulips", title: "عاداتي", value: activeHabits.length ? `${doneHabitsToday}/${activeHabits.length}` : "" },
    { show: enabled.journal, href: "/journal", art: "letter", title: "يوميّاتي" },
    { show: enabled.health, href: "/health/water", art: "bottle", title: "الماء", value: waterPct ? `${waterPct}%` : "" },
    { show: enabled.stickers, href: "/stickers", art: "berries", title: "ملصقاتي" },
  ] as const;

  const commonMoods = ["happy", "calm", "neutral", "sad", "tired"];
  if (todayMood && !commonMoods.includes(todayMood.moodKey)) commonMoods[2] = todayMood.moodKey;
  const moodChoices = expandedMoods ? MOOD_OPTIONS : MOOD_OPTIONS.filter(m => commonMoods.includes(m.key));

  async function recordMood(mood: typeof MOOD_OPTIONS[number]) {
    const now = new Date().toISOString();
    await upsertItem("moodEntries", {
      ...todayMood,
      id: todayMood?.id ?? `mood-${todayIso}`,
      userId: profile.id,
      entryDate: todayIso,
      moodKey: mood.key,
      moodLabel: mood.ar,
      color: mood.color,
      createdAt: todayMood?.createdAt ?? now,
      updatedAt: now,
    });
  }

  const labels: Record<string,string> = {
    greeting:"تحية اليوم", year_progress:"رحلة العام", todays_focus:"أولويات اليوم", daily_overview:"المواعيد المقبلة",
    prayers:"مواقيت الصلاة", mood_gratitude:"مزاجي", water_focus:"شرب الماء", smart_insights:"عاداتي",daily_quote:"اقتباس وتدوين"
  };
  const blank = hydrated && !Object.values(data).some(collection => collection.length > 0);
  function heading(title:string,href:string,label:string){
    return <div className="spread"><h2>{title}</h2><Link className="index-link" href={href}>{label}<ChevronLeft size={15} className="ltr:rotate-180"/></Link></div>
  }
  const sections:Record<string,React.ReactNode>={
    greeting: <>
      <div className="panorama">
        <img src={diaryImage("cover")} alt="" fetchPriority="high" />
        <div className="salute">
          <h1>{tr(greeting)}{name && <span>، {name}</span>}</h1>
          <p>{formatDateLocalized(todayIso,loc,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</p>
          {hijriStr && <small>{hijriStr}</small>}
          {profile.wordOfTheYear && <small>«{profile.wordOfTheYear}»</small>}
          <Link href="/ritual">
            {doneRitual ? <Check size={15}/> : <Heart size={14} fill="currentColor"/>}
            {isEvening ? "روتين المساء" : "روتين الصباح"}
            <ChevronLeft size={15} className="ltr:rotate-180"/>
          </Link>
        </div>
      </div>
      {enabled.calendar && <div className="week">{week.map(day =>
        <Link key={day} href={`/calendar?date=${day}`} aria-current={day===todayIso?"date":undefined}>
          {formatDateLocalized(day,loc,{weekday:"short"})}
          <b>{Number(day.slice(-2))}</b>
          {occurrences(data.calendarEvents,day,day).length>0 && <i/>}
        </Link>)}</div>}
      <div className="diary-links">
        {shortcuts.filter(item=>item.show).map(item=>
          <Link key={item.href} href={item.href}>
            <Sticker name={item.art} />
            {tr(item.title)}
            {"value" in item && item.value && <small dir="ltr">{item.value}</small>}
          </Link>
        )}
      </div>
    </>,
    todays_focus: enabled.tasks && <div className="focus-paper">
      <div className="spread">
        <h2><Sticker name="bow" className="size-9"/>أولوياتي اليوم</h2>
        <Link className="index-link" href={"/planner/daily?date="+todayIso}>{focusTasks.length ? `${focusTasks.filter(t=>t.status==="completed").length} من ${focusTasks.length}` : "مخطّط اليوم"} <ChevronLeft size={15} className="ltr:rotate-180"/></Link>
      </div>
      {focusTasks.map(t=><button key={t.id} className="task-line" aria-pressed={t.status==="completed"} onClick={()=>toggleTask(t.id)}>
        <i>{t.status==="completed" && <Check size={16}/>}</i><span>{t.title}</span>{t.dueTime && <time>{t.dueTime}</time>}
      </button>)}
      {focusTasks.length<3 ? <form className="task-line" onSubmit={addInlineTask}>
        <input id="focus-input" aria-label="أولوية اليوم" value={inlineTask} onChange={e=>setInlineTask(e.target.value)} placeholder={focusTasks.length?"أضيفي أولوية أخرى":"ما أهمّ شيء تودّين إنجازه؟"}/>
        <button aria-label="إضافة أولوية" onClick={e=>{if(!inlineTask.trim()){e.preventDefault();document.getElementById("focus-input")?.focus()}}}><Plus size={21}/></button>
      </form> : <Link href="/tasks" className="index-link pt-2">كل المهام <ChevronLeft size={15}/></Link>}
    </div>,
    daily_overview: enabled.calendar && <div className="agenda-strip">
      {heading("مواعيدي القادمة","/calendar","التقويم")}
      {upcomingEvents.length ? upcomingEvents.map(e=><Link key={e.id+e.startAt} className="appointment" href={`/calendar?date=${e.startAt.slice(0,10)}`}>
        <time>{e.allDay?"طوال اليوم":e.startAt.slice(11,16)}</time>
        <div style={{borderColor:e.color}}><strong>{e.title}</strong><small>{e.startAt.startsWith(todayIso)?"اليوم":formatDateLocalized(e.startAt.slice(0,10),loc,{weekday:"long",month:"short",day:"numeric"})}</small></div>
      </Link>) : <button className="flex w-full items-center gap-3 text-start cursor-pointer" onClick={()=>openQuickAdd("event")}>
        <Sticker name="calendar" className="size-14"/>
        <span className="text-sm text-muted">لا مواعيد قريبة</span>
        <span className="ms-auto flex items-center gap-1 text-xs font-bold text-primary"><CalendarPlus size={16}/>أضيفي موعدًا</span>
      </button>}
    </div>,
    smart_insights:enabled.habits && <div className="habit-page space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <StoryIllustration name="cute-flower-habit" alt="عاداتي" size="sm" className="h-11 w-11 rounded-xl" priority />
          <h2>عاداتي اليومية</h2>
        </div>
        <Link className="index-link" href="/habits">كل العادات<ChevronLeft size={15} className="ltr:rotate-180"/></Link>
      </div>
      {activeHabits.length ? activeHabits.map(h=>{
        const done=calculateHabitStats(h,data.habitEntries,todayIso).completedToday;
        return <button key={h.id} onClick={()=>toggleHabitToday(h.id)} aria-pressed={done} className="habit-line">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: "var(--surface-alt)", color: "var(--primary)" }}>
            <Sprout size={18}/>
          </span>
          <span className={`font-medium ${done ? "line-through text-muted" : "text-ink"}`}>{h.title}</span>
          <span className="ms-auto flex gap-1">{week.map(day=><i key={day} className={day===todayIso?"today":""} style={{backgroundColor:data.habitEntries.some(e=>e.habitId===h.id&&e.entryDate===day&&e.status==="completed")?"var(--primary)":undefined}}/>)}</span>
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${done ? "bg-primary text-primary-text animate-bloom" : "bg-surface text-muted"}`}>
            {done ? <Check size={15}/> : <Plus size={15}/>}
          </span>
        </button>
      }):(
        <div className="space-y-2.5">
          <p className="text-xs text-muted">اختاري عادة لتبدئي بها اليوم</p>
          <div className="flex flex-wrap gap-2">
            {[
              { title: "قراءة 10 دقائق", color: "#3E6250" },
              { title: "مشي 20 دقيقة", color: "#D97455" },
              { title: "أذكار الصباح والمساء", color: "#1E4D40" },
            ].map((s) => (
              <button
                key={s.title}
                type="button"
                onClick={() => quickStartHabit(s.title, s.color)}
                className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-ink border border-ink/10 shadow-2xs active:scale-95 transition-transform cursor-pointer"
              >
                <span className="h-2 w-2 rounded-full bg-primary" />
                <span>+ {s.title}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>,
    year_progress: (
      <div className="space-y-2">
        <Link href="/planner/yearly" className="annual rounded-2xl bg-surface border border-ink/7 px-3.5 py-3 shadow-2xs">
          <span className="font-semibold text-ink">
            {yearProg.status==="upcoming" ? `باقٍ ${yearProg.daysUntilStart} أيام على ${yearProg.year}` : `اليوم ${yearProg.dayOfYear} من ${yearProg.totalDays} (${yearProg.year})`}
          </span>
          {data.goals.length>0 && <span className="text-primary font-bold">تقدّم الأهداف {goalsPct}%</span>}
          {yearProg.status!=="upcoming" && <progress max="100" value={yearProg.percentCompleted}/>}
        </Link>
        {(() => {
          const pinned = data.countdowns
            .filter((c) => c.pinnedToHome)
            .map((c) => ({ c, st: getCountdownStatus(c.targetDate, todayIso) }))
            .filter((x) => x.st.daysLeft >= 0)
            .sort((a, b) => a.st.daysLeft - b.st.daysLeft)[0];
          return (
            <Link
              href="/countdowns"
              className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs border border-ink/7"
              style={{ backgroundColor: pinned ? `color-mix(in srgb, ${pinned.c.color} 11%, var(--surface))` : "var(--wash)" }}
            >
              <span className="font-bold text-ink truncate">
                {pinned ? `العدّ التنازلي: ${pinned.c.title}` : "أضيفي عدّادًا لموعدك القادم"}
              </span>
              <span className="shrink-0 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-extrabold text-primary tabular-nums">
                {pinned ? pinned.st.labelAr : "فتح ←"}
              </span>
            </Link>
          );
        })()}
      </div>
    ),
    prayers: preferences.enabledModules.spiritual && prayerTimes ? (
        (() => {
          const nextPrayer = getNextPrayerInfo(prayerTimes, new Date(), profile.timezone);
          return (
            <section
              className="alive-card space-y-3"
              style={{ background: "var(--highlight)" }}
            >
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <StoryIllustration
                    name="prayer-mosque"
                    alt="مواقيت الصلاة"
                    size="sm"
                    className="size-16 rounded-xl" priority
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-primary truncate">
                      مواقيت {cityLabel}
                    </p>
                    <p className="text-sm font-extrabold text-ink leading-snug">
                      القادمة: <span className="text-primary">{nextPrayer.labelAr}</span>{" "}
                      <span className="tabular-nums">{nextPrayer.time}</span>
                    </p>
                    <p className="text-[11px] text-muted">{nextPrayer.countdownAr}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <Link href="/spiritual/prayers" className="text-[11px] font-bold text-primary hover:underline">
                    الصلوات ←
                  </Link>
                  <Link
                    href="/spiritual/adhkar"
                    className="rounded-full bg-primary/12 px-2.5 py-0.5 text-[10px] font-bold text-primary"
                  >
                    الأذكار
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1 text-center">
                {(
                  [
                    ["fajr", "الفجر", prayerTimes.fajr],
                    ["dhuhr", "الظهر", prayerTimes.dhuhr],
                    ["asr", "العصر", prayerTimes.asr],
                    ["maghrib", "المغرب", prayerTimes.maghrib],
                    ["isha", "العشاء", prayerTimes.isha],
                  ] as const
                ).map(([key, label, time]) => {
                  const recorded = data.prayerEntries.some(
                    (e) => e.entryDate === todayIso && e.prayerKey === key && e.status === "completed"
                  );
                  const isNext = nextPrayer.key === key;
                  return (
                    <Link
                      key={key}
                      href="/spiritual/prayers"
                      className={`rounded-xl py-1.5 transition-colors ${
                        isNext ? "bg-primary text-primary-text shadow-2xs" : "bg-surface/65"
                      }`}
                    >
                      <div className={`text-[11px] ${isNext ? "text-primary-text font-bold" : recorded ? "text-primary font-bold" : "text-muted"}`}>
                        {label}
                      </div>
                      <div className={`text-[13px] tabular-nums mt-0.5 font-bold ${isNext ? "text-primary-text" : recorded ? "text-primary" : "text-ink"}`}>
                        {time}
                      </div>
                      {recorded && !isNext ? <span className="mx-auto mt-1 block h-1 w-1 rounded-full bg-primary-text" /> : null}
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })()
      ) : null,
    mood_gratitude: enabled.mood_garden && <div className="mood-diary">
      <div className="spread">
        <h2>كيف تشعرين اليوم؟</h2>
        <Link className="index-link" href={`/mood-garden?date=${todayIso}`}>حديقتي<ChevronLeft size={15} className="ltr:rotate-180"/></Link>
      </div>
      <div className="feelings">
        {moodChoices.map(m =>
          <button key={m.key} aria-pressed={m.key===todayMood?.moodKey} onClick={()=>recordMood(m)}>
            <Sticker name={m.key}/>
            {m[loc]}
          </button>
        )}
        <button className="more-feelings" aria-expanded={expandedMoods} onClick={()=>setExpandedMoods(!expandedMoods)}>
          <span>{expandedMoods ? "−" : "+"}</span>{expandedMoods ? "أقل" : "المزيد"}
        </button>
      </div>
      {todayMood && <button className="index-link" onClick={()=>openQuickAdd("mood")}>
        <Check size={15}/> {MOOD_OPTIONS.find(m=>m.key===todayMood.moodKey)?.[loc] ?? todayMood.moodLabel} · {todayMood.note ? "تعديل ملاحظتي" : "أضيفي ملاحظة"}
      </button>}
    </div>,
    water_focus:enabled.health && <div className="space-y-2.5">
      <div
        className="alive-card space-y-3"
        style={{ background: "var(--highlight)" }}
      >
        <div className="flex items-center gap-3">
          <StoryIllustration name="wellness-water" alt="شرب الماء" size="sm" className="h-14 w-14 rounded-2xl shadow-2xs" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-ink">ارتواء اليوم</p>
            <p className="text-base font-extrabold text-ink tabular-nums">
              {todayWaterMl} <span className="text-xs font-medium text-muted">/ {preferences.waterTargetMl} مل</span>
            </p>
            <div className="flex items-center gap-1 mt-1.5">
              {Array.from({ length: waterGlassesTarget }, (_, idx) => (
                <span
                  key={idx}
                  className={`h-2.5 flex-1 rounded-full transition-all ${
                    idx < waterGlassesDone ? "bg-primary" : "bg-primary/18"
                  }`}
                />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={addWater}
            className="shrink-0 rounded-2xl bg-primary px-3.5 py-2.5 text-xs font-bold text-primary-text shadow-sm active:scale-92 transition-transform cursor-pointer"
          >
            + كوب
          </button>
        </div>
      </div>
      {(() => {
        const nowDate = new Date();
        const first = timeline.find(m => m.at > nowDate.getTime());
        const nextRem = first ? { reminder: first.reminder, next: {
          hhmm: first.hhmm, minutesUntil: Math.ceil((first.at - nowDate.getTime()) / 60000),
        } } : getReminderSchedule(data.reminders, nowDate, profile, preferences.prayerSettings, preferences.notificationSettings)[0];
        return (
          <Link
            href="/reminders"
            className="flex items-center gap-2.5 rounded-2xl bg-surface border border-ink/8 px-3.5 py-2.5 text-[13px] shadow-2xs"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-alt text-primary">
              <BellRing size={16} />
            </span>
            {nextRem?.next ? (
              <span className="truncate text-muted">
                التذكير القادم: <strong className="text-ink">{nextRem.reminder.title}</strong> • {nextRem.next.hhmm} ({formatMinutesUntilAr(nextRem.next.minutesUntil)})
              </span>
            ) : (
              <span className="text-ink font-medium">تذكيرات الماء والصلاة والأذكار</span>
            )}
            <ChevronLeft size={15} className="ms-auto shrink-0 text-muted ltr:rotate-180" />
          </Link>
        );
      })()}
    </div>,
    daily_quote:<div className="closing"><Sticker name="tea" className="mx-auto size-20"/><blockquote>«{dailyQuote[loc]}»</blockquote><Link href="/journal">دوّني يومك</Link> · <Link href="/gratitude">سجّلي امتنانك</Link></div>
  };

  const visible = widgets.filter(w => w.visible && sections[w.id]);
  return <div className="daybook">
    {visible.map(w => <section key={w.id} data-section={w.id}>{sections[w.id]}</section>)}
    <footer className="diary-footer space-y-3">
    {!profile.onboardingCompleted && <div className="spread">
      <Link href="/onboarding" className="font-semibold text-primary">خصّصي مفكّرتك</Link>
      {blank && !profile.demoModeEnabled && <button data-demo onClick={loadDemoData}>جرّبي نموذجًا</button>}
    </div>}
    <button onClick={()=>setEditMode(true)} className="index-link mx-auto"><SlidersHorizontal size={16}/>تخصيص الصفحة</button>
    </footer>
    <BottomSheet open={editMode} onClose={()=>setEditMode(false)} title="ترتيب الصفحة">
        <div className="inset-group">
          {widgets.map((w, idx) => (
            <div key={w.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
              <span className="font-medium text-ink">{labels[w.id] || w.id}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (idx === 0) return;
                    const list = [...widgets];
                    [list[idx], list[idx - 1]] = [list[idx - 1], list[idx]];
                    updatePreferences({ dashboardLayout: list.map((x, i) => ({ ...x, order: i })) });
                  }}
                  aria-label="لأعلى"
                  className="touch-target grid place-items-center cursor-pointer text-muted"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (idx === widgets.length - 1) return;
                    const list = [...widgets];
                    [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
                    updatePreferences({ dashboardLayout: list.map((x, i) => ({ ...x, order: i })) });
                  }}
                  aria-label="لأسفل"
                  className="touch-target grid place-items-center cursor-pointer text-muted"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updatePreferences({
                      dashboardLayout: widgets.map((x) => (x.id === w.id ? { ...x, visible: !x.visible } : x)),
                    })
                  }
                  aria-label="إظهار أو إخفاء"
                  className="touch-target grid place-items-center cursor-pointer"
                >
                  {w.visible ? <Eye className="h-3.5 w-3.5 text-primary" /> : <EyeOff className="h-3.5 w-3.5 text-muted" />}
                </button>
              </div>
            </div>
          ))}
        </div>
        <Button variant="ghost" onClick={()=>updatePreferences({dashboardLayout:DEFAULT_DASHBOARD_WIDGETS})}>استعادة الترتيب الأصلي</Button>
    </BottomSheet>
  </div>;
}
