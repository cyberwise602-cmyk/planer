import type {
  Achievement,
  Book,
  Course,
  FocusSession,
  Goal,
  Habit,
  HabitEntry,
  Memory,
  MoodEntry,
  SavingsGoal,
  Task,
  CurrencyCode,
} from "@/types/models";
import { calculateHabitStats } from "./habits";
import { addAmounts } from "./finance";

export interface WrappedSummary {
  year: number;
  goalsAchieved: number;
  goalsTotal: number;
  tasksCompleted: number;
  focusHours: number;
  booksCompleted: number;
  coursesCompleted: number;
  achievementsCount: number;
  memoriesCount: number;
  moodCount: number;
  topHabit: { title: string; consistencyPct: number } | null;
  savingsByCurrency: { currency: CurrencyCode; total: number }[];
  recentAchievements: Achievement[];
  topMoods: { moodKey: string; label: string; color: string; count: number }[];
}

export function buildWrappedSummary(
  year: number,
  data: {
    goals: Goal[];
    tasks: Task[];
    focusSessions: FocusSession[];
    books: Book[];
    courses: Course[];
    achievements: Achievement[];
    memories: Memory[];
    moodEntries: MoodEntry[];
    habits: Habit[];
    habitEntries: HabitEntry[];
    savingsGoals: SavingsGoal[];
  }
): WrappedSummary {
  const prefix = `${year}-`;
  const yearGoals = data.goals.filter((g) => g.year === year);
  const yearTasks = data.tasks.filter(
    (t) => t.status === "completed" && !t.deletedAt && (t.completedAt?.startsWith(prefix) || t.dueDate?.startsWith(prefix))
  );
  const focusMinutes = data.focusSessions
    .filter((f) => f.startedAt.startsWith(prefix))
    .reduce((sum, f) => sum + (f.actualMinutes || 0), 0);
  const booksCompleted = data.books.filter(
    (b) => b.status === "completed" && (!b.completionDate || b.completionDate.startsWith(prefix))
  ).length;
  const coursesCompleted = data.courses.filter(
    (c) => c.status === "completed" && (!c.completionDate || c.completionDate.startsWith(prefix))
  ).length;
  const yearAchievements = data.achievements.filter((a) => a.achievedOn.startsWith(prefix));
  const yearMemories = data.memories.filter((m) => m.memoryDate.startsWith(prefix));
  const yearMoods = data.moodEntries.filter((m) => m.entryDate.startsWith(prefix));

  const habitRanks = data.habits
    .filter((h) => !h.isArchived)
    .map((h) => ({
      title: h.title,
      consistencyPct: calculateHabitStats(h, data.habitEntries).consistency30Pct,
    }))
    .sort((a, b) => b.consistencyPct - a.consistencyPct);

  const byCurrencyMap = new Map<CurrencyCode, number[]>();
  for (const sg of data.savingsGoals) {
    const arr = byCurrencyMap.get(sg.currency) ?? [];
    arr.push(sg.savedAmount);
    byCurrencyMap.set(sg.currency, arr);
  }
  const savingsByCurrency = Array.from(byCurrencyMap.entries()).map(([currency, amounts]) => ({
    currency,
    total: addAmounts(amounts, currency),
  }));

  const moodCounts = new Map<string, { moodKey: string; label: string; color: string; count: number }>();
  for (const m of yearMoods) {
    const existing = moodCounts.get(m.moodKey);
    if (existing) existing.count++;
    else moodCounts.set(m.moodKey, { moodKey: m.moodKey, label: m.moodLabel || m.moodKey, color: m.color, count: 1 });
  }

  return {
    year,
    goalsAchieved: yearGoals.filter((g) => g.status === "completed").length,
    goalsTotal: yearGoals.length,
    tasksCompleted: yearTasks.length,
    focusHours: Number((focusMinutes / 60).toFixed(1)),
    booksCompleted,
    coursesCompleted,
    achievementsCount: yearAchievements.length,
    memoriesCount: yearMemories.length,
    moodCount: yearMoods.length,
    topHabit: habitRanks[0] && habitRanks[0].consistencyPct > 0 ? habitRanks[0] : null,
    savingsByCurrency,
    recentAchievements: yearAchievements.slice(0, 6),
    topMoods: Array.from(moodCounts.values()).sort((a, b) => b.count - a.count).slice(0, 5),
  };
}
