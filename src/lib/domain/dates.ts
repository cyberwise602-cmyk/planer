import type { Locale } from "@/types/models";

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

export function toISODate(date: Date = new Date(), timeZone?: string): string {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(date);
      const y = parts.find((p) => p.type === "year")?.value ?? String(date.getFullYear());
      const m = parts.find((p) => p.type === "month")?.value ?? String(date.getMonth() + 1).padStart(2, "0");
      const d = parts.find((p) => p.type === "day")?.value ?? String(date.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    } catch {
      // fall through
    }
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(iso: string, delta: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + delta);
  return toISODate(d);
}

export function diffDays(startIso: string, endIso: string): number {
  const a = parseISODate(startIso);
  const b = parseISODate(endIso);
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function getDayOfYear(dateOrIso: Date | string): number {
  const d = typeof dateOrIso === "string" ? parseISODate(dateOrIso) : dateOrIso;
  const start = new Date(d.getFullYear(), 0, 0, 12, 0, 0, 0);
  const cur = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0);
  return Math.floor((cur.getTime() - start.getTime()) / 86_400_000);
}

export function getYearProgress(targetYear: number, todayIso: string = toISODate()) {
  const today = parseISODate(todayIso);
  const currentYear = today.getFullYear();
  const totalDays = daysInYear(targetYear);

  if (currentYear < targetYear) {
    return {
      year: targetYear,
      totalDays,
      dayOfYear: 0,
      daysRemaining: totalDays,
      percentCompleted: 0,
      daysUntilStart: diffDays(todayIso, `${targetYear}-01-01`),
      status: "upcoming" as const,
    };
  }
  if (currentYear > targetYear) {
    return {
      year: targetYear,
      totalDays,
      dayOfYear: totalDays,
      daysRemaining: 0,
      percentCompleted: 100,
      daysUntilStart: 0,
      status: "past" as const,
    };
  }

  const dayOfYear = Math.min(totalDays, Math.max(1, getDayOfYear(todayIso)));
  const daysRemaining = Math.max(0, totalDays - dayOfYear);
  const percentCompleted = Number(((dayOfYear / totalDays) * 100).toFixed(1));
  return {
    year: targetYear,
    totalDays,
    dayOfYear,
    daysRemaining,
    percentCompleted,
    daysUntilStart: 0,
    status: "active" as const,
  };
}

export function getDatesInYear(year: number): string[] {
  const total = daysInYear(year);
  const result: string[] = [];
  const d = new Date(year, 0, 1, 12, 0, 0, 0);
  for (let i = 0; i < total; i++) {
    result.push(toISODate(d));
    d.setDate(d.getDate() + 1);
  }
  return result;
}

export function getMonthDays(year: number, month: number, firstDayOfWeek = 6): { date: string; inMonth: boolean }[] {
  const first = new Date(year, month - 1, 1, 12, 0, 0, 0);
  const startDow = first.getDay();
  const lead = (startDow - firstDayOfWeek + 7) % 7;
  const start = new Date(year, month - 1, 1 - lead, 12, 0, 0, 0);
  const lastDay = new Date(year, month, 0, 12, 0, 0, 0).getDate();
  const totalCells = Math.ceil((lead + lastDay) / 7) * 7;

  const cells: { date: string; inMonth: boolean }[] = [];
  for (let i = 0; i < totalCells; i++) {
    const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12, 0, 0, 0);
    cells.push({
      date: toISODate(cur),
      inMonth: cur.getMonth() === month - 1,
    });
  }
  return cells;
}

export function getWeekStart(iso: string, firstDayOfWeek = 6): string {
  const d = parseISODate(iso);
  const diff = (d.getDay() - firstDayOfWeek + 7) % 7;
  d.setDate(d.getDate() - diff);
  return toISODate(d);
}

export function getWeekDates(weekStartIso: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStartIso, i));
}

export function getHijriDate(
  dateOrIso: Date | string = new Date(),
  locale: Locale = "ar",
  offsetDays = 0
): string {
  const base = typeof dateOrIso === "string" ? parseISODate(dateOrIso) : new Date(dateOrIso);
  if (offsetDays !== 0) base.setDate(base.getDate() + offsetDays);
  const intlLocale =
    locale === "ar"
      ? "ar-DZ-u-ca-islamic-umalqura-nu-latn"
      : locale === "fr"
        ? "fr-FR-u-ca-islamic-umalqura"
        : "en-US-u-ca-islamic-umalqura";
  try {
    return new Intl.DateTimeFormat(intlLocale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(base);
  } catch {
    return new Intl.DateTimeFormat(locale === "ar" ? "ar" : locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(base);
  }
}

export function formatDateLocalized(
  iso: string,
  locale: Locale = "ar",
  options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric" }
): string {
  const loc = locale === "ar" ? "ar-DZ-u-nu-latn" : locale === "fr" ? "fr-FR" : "en-US";
  return new Intl.DateTimeFormat(loc, options).format(parseISODate(iso));
}

export function formatMonthName(month: number, locale: Locale = "ar"): string {
  const d = new Date(2027, month - 1, 15, 12, 0, 0);
  const loc = locale === "ar" ? "ar-DZ" : locale === "fr" ? "fr-FR" : "en-US";
  return new Intl.DateTimeFormat(loc, { month: "long" }).format(d);
}

export function getWeekdayLabels(firstDayOfWeek = 6, locale: Locale = "ar", short = true): string[] {
  const loc = locale === "ar" ? "ar-DZ" : locale === "fr" ? "fr-FR" : "en-US";
  const fmt = new Intl.DateTimeFormat(loc, { weekday: short ? "short" : "long" });
  // 2027-01-03 is a Sunday (day 0)
  return Array.from({ length: 7 }, (_, i) => {
    const dow = (firstDayOfWeek + i) % 7;
    const d = new Date(2027, 0, 3 + dow, 12, 0, 0);
    return fmt.format(d);
  });
}

export function getSleepDurationMinutes(bedtime: string, wakeTime: string): number {
  const [bh, bm] = bedtime.split(":").map(Number);
  const [wh, wm] = wakeTime.split(":").map(Number);
  if ([bh, bm, wh, wm].some((n) => Number.isNaN(n))) return 0;
  const start = bh * 60 + bm;
  let end = wh * 60 + wm;
  if (end <= start) end += 1440;
  return Math.min(1440, end - start);
}

export function normalizeArabic(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "") // strip tashkeel & tatweel
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

export function getRamadanStatus(
  startDateIso: string,
  durationDays: 29 | 30 = 30,
  todayIso: string = toISODate()
) {
  const startDiff = diffDays(todayIso, startDateIso);
  if (startDiff > 0) {
    return {
      phase: "before" as const,
      daysUntilStart: startDiff,
      currentDay: 0,
      daysRemaining: durationDays,
      startDate: startDateIso,
      endDate: addDays(startDateIso, durationDays - 1),
    };
  }
  const dayNumber = Math.abs(startDiff) + 1;
  if (dayNumber <= durationDays) {
    return {
      phase: "during" as const,
      daysUntilStart: 0,
      currentDay: dayNumber,
      daysRemaining: Math.max(0, durationDays - dayNumber),
      startDate: startDateIso,
      endDate: addDays(startDateIso, durationDays - 1),
    };
  }
  return {
    phase: "after" as const,
    daysUntilStart: 0,
    currentDay: durationDays,
    daysRemaining: 0,
    startDate: startDateIso,
    endDate: addDays(startDateIso, durationDays - 1),
  };
}
