import type { Goal, Task } from "@/types/models";

export function calculateGoalProgress(goal: Goal, linkedTasks: Task[] = []): number {
  if (goal.status === "completed") return 100;

  if (goal.measurementType === "binary") {
    return goal.currentValue >= 1 ? 100 : 0;
  }

  if (goal.measurementType === "milestones") {
    if (goal.milestones.length > 0) {
      const done = goal.milestones.filter((m) => m.completed).length;
      return Math.round((done / goal.milestones.length) * 100);
    }
    if (linkedTasks.length > 0) {
      const doneTasks = linkedTasks.filter((t) => t.status === "completed" && !t.deletedAt).length;
      return Math.round((doneTasks / linkedTasks.length) * 100);
    }
    return 0;
  }

  if (goal.autoProgress && linkedTasks.length > 0 && goal.currentValue === 0 && goal.milestones.length === 0) {
    const activeTasks = linkedTasks.filter((t) => !t.deletedAt && t.status !== "archived");
    if (activeTasks.length > 0) {
      const done = activeTasks.filter((t) => t.status === "completed").length;
      return Math.round((done / activeTasks.length) * 100);
    }
  }

  if (goal.targetValue <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((goal.currentValue / goal.targetValue) * 100)));
}

export function averageGoalProgress(goals: Goal[], tasks: Task[] = []): number {
  const active = goals.filter((g) => g.status === "active" || g.status === "completed");
  if (active.length === 0) return 0;
  const sum = active.reduce((acc, g) => {
    const linked = tasks.filter((t) => t.goalId === g.id);
    return acc + calculateGoalProgress(g, linked);
  }, 0);
  return Math.round(sum / active.length);
}
