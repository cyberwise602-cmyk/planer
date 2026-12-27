import type { CycleEntry } from "@/types/models";
import { addDays, diffDays } from "./dates";

export interface CycleEstimate {
  averageCycleLength: number | null;
  averagePeriodLength: number | null;
  estimatedNextStart: string | null;
  disclaimer: string;
}

/**
 * Estimates only — never medical advice, diagnosis, or contraception.
 */
export function estimateNextCycle(entries: CycleEntry[]): CycleEstimate {
  const disclaimer = "تقدير إحصائي بسيط مبني على السجل المدخل فقط، وليس تشخيصًا طبيًا أو وسيلة لتنظيم الحمل.";
  if (entries.length === 0) {
    return {
      averageCycleLength: null,
      averagePeriodLength: null,
      estimatedNextStart: null,
      disclaimer,
    };
  }

  const sorted = [...entries].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const cycleLengths: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const gap = diffDays(sorted[i - 1].startDate, sorted[i].startDate);
    if (gap >= 15 && gap <= 60) cycleLengths.push(gap);
  }

  const periodLengths: number[] = [];
  for (const e of sorted) {
    if (e.endDate) {
      const len = diffDays(e.startDate, e.endDate) + 1;
      if (len >= 1 && len <= 15) periodLengths.push(len);
    }
  }

  const avgCycle =
    cycleLengths.length > 0
      ? Math.round(cycleLengths.reduce((s, n) => s + n, 0) / cycleLengths.length)
      : 28;
  const avgPeriod =
    periodLengths.length > 0
      ? Math.round(periodLengths.reduce((s, n) => s + n, 0) / periodLengths.length)
      : null;

  const latest = sorted[sorted.length - 1];
  return {
    averageCycleLength: cycleLengths.length > 0 ? avgCycle : null,
    averagePeriodLength: avgPeriod,
    estimatedNextStart: addDays(latest.startDate, avgCycle),
    disclaimer,
  };
}
