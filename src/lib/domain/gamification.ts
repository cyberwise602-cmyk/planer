import type { Book, Goal, Review, SavingsGoal, Task } from "@/types/models";

export interface BadgeInfo {
  id: string;
  labelAr: string;
  labelEn: string;
  labelFr: string;
  unlocked: boolean;
}

/**
 * Optional, supportive, non-competitive gamification.
 * STRICT RULE: Never awards points/badges for religious worship,
 * health/weight metrics, cycle logs, or emotional states.
 */
export function computeProductivityProgress(input: {
  tasks: Task[];
  goals: Goal[];
  reviews: Review[];
  books: Book[];
  savingsGoals: SavingsGoal[];
}) {
  const completedTasks = input.tasks.filter((t) => t.status === "completed" && !t.deletedAt).length;
  const completedGoals = input.goals.filter((g) => g.status === "completed").length;
  const weeklyReviews = input.reviews.filter((r) => r.reviewType === "weekly").length;
  const completedBooks = input.books.filter((b) => b.status === "completed").length;
  const savingsMilestones = input.savingsGoals.filter((s) => s.savedAmount > 0).length;

  const xp =
    completedTasks * 10 +
    completedGoals * 100 +
    weeklyReviews * 40 +
    completedBooks * 60 +
    savingsMilestones * 50;
  const level = Math.floor(xp / 250) + 1;
  const currentLevelXp = xp % 250;

  const badges: BadgeInfo[] = [
    {
      id: "first_goal",
      labelAr: "أول هدف مكتمل",
      labelEn: "First Completed Goal",
      labelFr: "Premier objectif atteint",
      unlocked: completedGoals >= 1,
    },
    {
      id: "first_review",
      labelAr: "أول مراجعة أسبوعية",
      labelEn: "First Weekly Review",
      labelFr: "Première revue hebdomadaire",
      unlocked: weeklyReviews >= 1,
    },
    {
      id: "ten_tasks",
      labelAr: "إنجاز 10 مهام",
      labelEn: "10 Tasks Completed",
      labelFr: "10 tâches terminées",
      unlocked: completedTasks >= 10,
    },
    {
      id: "first_book",
      labelAr: "أول كتاب مكتمل",
      labelEn: "First Book Finished",
      labelFr: "Premier livre terminé",
      unlocked: completedBooks >= 1,
    },
    {
      id: "first_savings",
      labelAr: "أول خطوة ادخار",
      labelEn: "First Savings Step",
      labelFr: "Premier pas d'épargne",
      unlocked: savingsMilestones >= 1,
    },
  ];

  return { xp, level, currentLevelXp, nextLevelXp: 250, badges };
}
