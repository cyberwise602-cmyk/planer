import { addDays, parseISODate } from "./dates";

export interface YearHoliday {
  id: string;
  date: string; // YYYY-MM-DD
  titleAr: string;
  kind: "national" | "islamic" | "global";
  isProvisional?: boolean;
  color: string;
}

/**
 * 2027 Official & Islamic Calendar Occasions (Algeria / North Africa / Arab World).
 * Lunar Islamic dates are explicitly marked `isProvisional: true` as they depend on official moon sighting.
 */
export const HOLIDAYS_2027: YearHoliday[] = [
  { id: "h-2027-01-01", date: "2027-01-01", titleAr: "رأس السنة الميلادية 2027", kind: "global", color: "#2C4E68" },
  { id: "h-2027-01-12", date: "2027-01-12", titleAr: "رأس السنة الأمازيغية (ينّاير)", kind: "national", color: "#9A6B2F" },
  { id: "h-2027-02-08", date: "2027-02-08", titleAr: "بداية شهر رمضان المبارك (تقديري)", kind: "islamic", isProvisional: true, color: "#1E4D40" },
  { id: "h-2027-03-05", date: "2027-03-05", titleAr: "ليلة القدر المرتقبة 27 رمضان (تقديري)", kind: "islamic", isProvisional: true, color: "#B69148" },
  { id: "h-2027-03-10", date: "2027-03-10", titleAr: "عيد الفطر المبارك (تقديري)", kind: "islamic", isProvisional: true, color: "#1E4D40" },
  { id: "h-2027-05-01", date: "2027-05-01", titleAr: "عيد العمال العالمي", kind: "global", color: "#3E6250" },
  { id: "h-2027-05-16", date: "2027-05-16", titleAr: "يوم عرفة (تقديري)", kind: "islamic", isProvisional: true, color: "#1E4D40" },
  { id: "h-2027-05-17", date: "2027-05-17", titleAr: "عيد الأضحى المبارك (تقديري)", kind: "islamic", isProvisional: true, color: "#1E4D40" },
  { id: "h-2027-06-06", date: "2027-06-06", titleAr: "رأس السنة الهجرية 1449 هـ (تقديري)", kind: "islamic", isProvisional: true, color: "#1E4D40" },
  { id: "h-2027-06-15", date: "2027-06-15", titleAr: "يوم عاشوراء (تقديري)", kind: "islamic", isProvisional: true, color: "#1E4D40" },
  { id: "h-2027-07-05", date: "2027-07-05", titleAr: "عيد الاستقلال والشباب (الجزائر)", kind: "national", color: "#235949" },
  { id: "h-2027-08-15", date: "2027-08-15", titleAr: "المولد النبوي الشريف (تقديري)", kind: "islamic", isProvisional: true, color: "#1E4D40" },
  { id: "h-2027-11-01", date: "2027-11-01", titleAr: "ذكرى اندلاع الثورة التحريرية", kind: "national", color: "#A65C43" },
];

export function getHolidaysForDate(dateIso: string): YearHoliday[] {
  return HOLIDAYS_2027.filter((h) => h.date === dateIso);
}

export function getHolidaysForMonth(year: number, month: number): YearHoliday[] {
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  return HOLIDAYS_2027.filter((h) => h.date.startsWith(prefix));
}

export function getUpcomingHolidays(todayIso: string, limit = 5): YearHoliday[] {
  return HOLIDAYS_2027.filter((h) => h.date >= todayIso).slice(0, limit);
}

export interface CountdownStatus {
  daysLeft: number;
  status: "upcoming" | "today" | "past";
  labelAr: string;
}

const dayPlurals = new Intl.PluralRules("ar");

export function countdownDayUnit(days: number) {
  switch (dayPlurals.select(days)) {
    case "few": return "أيام";
    case "many": return "يومًا";
    default: return "يوم";
  }
}

export function getCountdownStatus(targetDateIso: string, todayIso: string): CountdownStatus {
  const target = parseISODate(targetDateIso);
  const today = parseISODate(todayIso);
  const daysLeft = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  if (daysLeft === 0) {
    return { daysLeft: 0, status: "today", labelAr: "اليوم!" };
  }
  if (daysLeft > 0) {
    return {
      daysLeft,
      status: "upcoming",
      labelAr: daysLeft === 1 ? "غدًا" : daysLeft === 2 ? "بعد يومين" : `بعد ${daysLeft} ${countdownDayUnit(daysLeft)}`,
    };
  }
  const ago = Math.abs(daysLeft);
  return {
    daysLeft,
    status: "past",
    labelAr: ago === 1 ? "مضى يوم واحد" : ago === 2 ? "مضى يومان" : `مضى ${ago} ${countdownDayUnit(ago)}`,
  };
}

/**
 * Computes the next due date for a recurring task when marked completed.
 */
export function computeNextRecurrenceDate(
  currentDueDate: string,
  frequency: "daily" | "weekly" | "monthly" | "weekdays" | "none"
): string | null {
  if (frequency === "none") return null;
  if (frequency === "daily") return addDays(currentDueDate, 1);
  if (frequency === "weekly") return addDays(currentDueDate, 7);
  if (frequency === "weekdays") {
    let next = addDays(currentDueDate, 1);
    // In North Africa / Algeria, Friday (5) & Saturday (6) are weekend; skip Fri/Sat
    for (let i = 0; i < 4; i++) {
      const dow = parseISODate(next).getDay();
      if (dow !== 5 && dow !== 6) return next;
      next = addDays(next, 1);
    }
    return next;
  }
  if (frequency === "monthly") {
    const d = parseISODate(currentDueDate);
    const origDay = d.getDate();
    const targetMonth = d.getMonth() + 1;
    const year = d.getFullYear() + Math.floor(targetMonth / 12);
    const monthIdx = targetMonth % 12;
    const maxDay = new Date(year, monthIdx + 1, 0).getDate();
    const clampedDay = Math.min(origDay, maxDay);
    return `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
  }
  return null;
}
