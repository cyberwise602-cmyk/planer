import type { Habit, HabitEntry } from "@/types/models";
import { addDays, parseISODate, toISODate } from "./dates";

export function isHabitScheduledForDate(habit: Habit, dateIso: string): boolean {
  const d = parseISODate(dateIso);
  const dow = d.getDay();
  if (habit.restDays.includes(dow)) return false;
  if (habit.frequency === "daily") return true;
  if (habit.frequency === "weekdays") return dow >= 0 && dow <= 4; // Sun-Thu MENA workweek or Mon-Fri customizable
  if (habit.frequency === "custom") return habit.targetDays.includes(dow);
  return true; // weekly / monthly flexible
}

/**
 * Gentle, non-punitive habit statistics.
 * Rest days and skipped days never break recovery streaks.
 */
export function calculateHabitStats(habit: Habit, entries: HabitEntry[], todayIso: string = toISODate()) {
  const map = new Map<string, HabitEntry>();
  for (const e of entries) {
    if (e.habitId === habit.id) map.set(e.entryDate, e);
  }

  // Current gentle streak: allows rest days without penalty
  let currentStreak = 0;
  for (let i = 0; i < 366; i++) {
    const iso = addDays(todayIso, -i);
    const entry = map.get(iso);
    if (entry?.status === "completed") {
      currentStreak++;
      continue;
    }
    if (entry?.status === "rest" || habit.restDays.includes(parseISODate(iso).getDay())) {
      continue;
    }
    // Today not yet checked does not break yesterday's streak
    if (i === 0 && !entry) continue;
    break;
  }

  // 30-day consistency
  let scheduled30 = 0;
  let completed30 = 0;
  for (let i = 0; i < 30; i++) {
    const iso = addDays(todayIso, -i);
    const entry = map.get(iso);
    if (entry?.status === "rest") continue;
    if (!isHabitScheduledForDate(habit, iso) && !entry) continue;
    scheduled30++;
    if (entry?.status === "completed") completed30++;
  }

  // 7-day consistency
  let scheduled7 = 0;
  let completed7 = 0;
  for (let i = 0; i < 7; i++) {
    const iso = addDays(todayIso, -i);
    const entry = map.get(iso);
    if (entry?.status === "rest") continue;
    if (!isHabitScheduledForDate(habit, iso) && !entry) continue;
    scheduled7++;
    if (entry?.status === "completed") completed7++;
  }

  // Best historical streak across all entries
  const completedDates = Array.from(map.values())
    .filter((e) => e.status === "completed")
    .map((e) => e.entryDate)
    .sort();
  let bestStreak = 0;
  let run = 0;
  let prev = "";
  for (const iso of completedDates) {
    if (!prev || addDays(prev, 1) === iso) {
      run++;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prev = iso;
  }

  const totalCompleted = completedDates.length;

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    totalCompleted,
    consistency7Pct: scheduled7 > 0 ? Math.round((completed7 / scheduled7) * 100) : 0,
    consistency30Pct: scheduled30 > 0 ? Math.round((completed30 / scheduled30) * 100) : 0,
    completedToday: map.get(todayIso)?.status === "completed",
    restToday: map.get(todayIso)?.status === "rest",
  };
}
