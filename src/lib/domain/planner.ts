import { addDays, diffDays, parseISODate, toISODate } from "./dates";
import type { CalendarEvent, Task } from "@/types/models";
import { uid } from "@/lib/utils";

export function planningDate(year: number, today: string, date?: string | null) {
  if (date && /^\d{4}-\d\d-\d\d$/.test(date) && addDays(date, 0) === date) return date;
  return today.startsWith(year + "-") ? today : year + "-01-01";
}

export const scenes = [
  "bedroom",
  "dusk",
  "garden",
  "terrace",
  "wishes",
  "market",
  "sand",
  "snapshots",
  "desk",
  "shelf",
  "morning",
  "evening",
];
export const tints = [
  "#8daac8",
  "#d8849e",
  "#a1b97d",
  "#c29ad5",
  "#df91af",
  "#e6bc66",
  "#74b7ac",
  "#dc9869",
  "#bb9866",
  "#be795e",
  "#a194c6",
  "#879bb5",
];

export function taskFor(userId: string, title: string, dueDate: string, goalId?: string): Task {
  const now = new Date().toISOString();
  return {
    id: uid(),
    userId,
    createdAt: now,
    updatedAt: now,
    title,
    dueDate,
    goalId,
    priority: "medium",
    status: "todo",
    isTopThree: false,
    description: "",
    category: "personal_development",
    tags: [],
    subtasks: [],
    notes: "",
  };
}

// Expand only the requested window. Series keep the original ID for editing and export.
export function occurrences(events: CalendarEvent[], from: string, through: string) {
  const result: CalendarEvent[] = [];
  for (const event of events) {
    const first = event.startAt.slice(0, 10);
    const last = event.endAt.slice(0, 10);
    if (first > through || last < first || addDays(first, 0) !== first || addDays(last, 0) !== last) continue;
    const rule = Object.fromEntries((event.rrule || "").split(";").map((pair) => pair.split("=")));
    const { FREQ: freq } = rule;
    const interval = Number(rule.INTERVAL ?? 1);
    const limit = rule.COUNT === undefined ? Infinity : Number(rule.COUNT);
    if (
      !Number.isSafeInteger(interval) ||
      interval <= 0 ||
      (rule.COUNT !== undefined && (!Number.isSafeInteger(limit) || limit <= 0)) ||
      !["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(freq) ||
      Object.keys(rule).some((k) => k.startsWith("BY"))
    ) {
      if (first >= from) result.push(event);
      continue;
    }

    const until = rule.UNTIL?.slice(0, 8);
    const base = parseISODate(first);
    const days = diffDays(first, event.endAt);
    const stride = interval * (freq === "WEEKLY" ? 7 : 1);
    const byDay = freq === "DAILY" || freq === "WEEKLY";
    const start = byDay ? Math.max(0, Math.ceil(diffDays(first, from) / stride)) : 0;
    let count = start;
    const span = diffDays(first, through);
    for (let i = start; count < limit && i * stride <= span; i++) {
      let date: string;
      if (byDay) date = addDays(first, i * stride);
      else {
        const d = new Date(base);
        d.setMonth(base.getMonth() + i * interval * (freq === "YEARLY" ? 12 : 1));
        if (!Number.isFinite(d.getTime()) || d.getFullYear() > 9999) break;
        date = toISODate(d);
        if (date > through) break;
        if (d.getDate() !== base.getDate()) continue;
      }
      if (date > through || (until && date.replaceAll("-", "") > until)) break;
      count++;
      if (date >= from)
        result.push({
          ...event,
          startAt: date + event.startAt.slice(10),
          endAt: addDays(date, days) + event.endAt.slice(10),
        });
    }
  }
  return result.sort((a, b) => a.startAt.localeCompare(b.startAt));
}

export function overlapping(events: CalendarEvent[], candidate: CalendarEvent) {
  if (candidate.allDay) return;
  const date = candidate.startAt.slice(0, 10);
  const end = candidate.rrule ? addDays(date, 366) : date;
  const busy = occurrences(
    events.filter((e) => e.id !== candidate.id && !e.allDay),
    date,
    end,
  );
  let i = 0;
  for (const slot of occurrences([candidate], date, end)) {
    while (i < busy.length && busy[i].endAt <= slot.startAt) i++;
    if (busy[i]?.startAt < slot.endAt) return busy[i];
  }
}
