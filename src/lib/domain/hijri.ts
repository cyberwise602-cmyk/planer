import type { PrayerSettings } from "@/types/models";
import { addDays, parseISODate } from "./dates";
import { calculatePrayerTimes } from "./prayer";
import { minutesToTime, timeToMinutes } from "./reminders";

export interface HijriDayInfo {
  day: number;
  monthName: string;
  year: number;
  formattedAr: string;
  isWhiteDay: boolean; // 13, 14, 15 Hijri
  isFriday: boolean; // Surah Al-Kahf
  isMonThu: boolean; // Voluntary fasting Mon/Thu
  occasionsAr: string[];
}

export function getHijriDayInfo(dateOrIso: Date | string = new Date(), offsetDays = 0): HijriDayInfo {
  const base = typeof dateOrIso === "string" ? parseISODate(dateOrIso) : new Date(dateOrIso);
  if (offsetDays !== 0) base.setDate(base.getDate() + offsetDays);

  let day = 1;
  let monthName = "";
  let year = 1448;
  try {
    const parts = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura-nu-latn", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).formatToParts(base);
    day = Number(parts.find((p) => p.type === "day")?.value) || 1;
    monthName = parts.find((p) => p.type === "month")?.value || "";
    year = Number(parts.find((p) => p.type === "year")?.value) || 1448;
  } catch {
    // fallback defaults
  }

  const dow = base.getDay();
  const isWhiteDay = day === 13 || day === 14 || day === 15;
  const isFriday = dow === 5;
  const isMonThu = dow === 1 || dow === 4;

  const occasionsAr: string[] = [];
  if (isFriday) occasionsAr.push("يوم الجمعة — تذكير بسورة الكهف والصلاة على النبي ﷺ");
  if (isWhiteDay) occasionsAr.push(`الأيام البيض (${day} ${monthName})`);
  if (isMonThu) occasionsAr.push(dow === 1 ? "سنة صيام الإثنين" : "سنة صيام الخميس");

  const formattedAr = `${day} ${monthName} ${year} هـ`.trim();
  return { day, monthName, year, formattedAr, isWhiteDay, isFriday, isMonThu, occasionsAr };
}

export interface ImsakiyaDayRow {
  ramadanDay: number;
  dateIso: string;
  weekdayAr: string;
  imsak: string;
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
}

/**
 * Generates a real astronomical Ramadan Imsakiya table using adhan for the selected city.
 * Imsak is conventionally calculated as 10 minutes prior to Fajr.
 */
export function generateRamadanImsakiya(
  startDateIso: string,
  durationDays: 29 | 30,
  latitude: number,
  longitude: number,
  timezone: string,
  prayerSettings: PrayerSettings
): ImsakiyaDayRow[] {
  const wdFmt = new Intl.DateTimeFormat("ar-DZ", { weekday: "short" });
  const rows: ImsakiyaDayRow[] = [];

  for (let i = 0; i < durationDays; i++) {
    const dateIso = addDays(startDateIso, i);
    const pt = calculatePrayerTimes(dateIso, latitude, longitude, timezone, prayerSettings);
    const imsak = minutesToTime(timeToMinutes(pt.fajr) - 10);
    rows.push({
      ramadanDay: i + 1,
      dateIso,
      weekdayAr: wdFmt.format(parseISODate(dateIso)),
      imsak,
      fajr: pt.fajr,
      sunrise: pt.sunrise,
      dhuhr: pt.dhuhr,
      asr: pt.asr,
      maghrib: pt.maghrib,
      isha: pt.isha,
    });
  }

  return rows;
}
