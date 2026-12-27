import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
} from "adhan";
import type { PrayerSettings } from "@/types/models";
import { addDays, parseISODate } from "./dates";

export interface CityPreset {
  nameAr: string;
  nameEn: string;
  country: string;
  lat: number;
  lon: number;
  timezone: string;
}

export const CITIES: CityPreset[] = [
  { nameAr: "الجزائر العاصمة", nameEn: "Algiers", country: "DZ", lat: 36.7538, lon: 3.0588, timezone: "Africa/Algiers" },
  { nameAr: "وهران", nameEn: "Oran", country: "DZ", lat: 35.6971, lon: -0.6308, timezone: "Africa/Algiers" },
  { nameAr: "قسنطينة", nameEn: "Constantine", country: "DZ", lat: 36.365, lon: 6.6147, timezone: "Africa/Algiers" },
  { nameAr: "عنابة", nameEn: "Annaba", country: "DZ", lat: 36.9, lon: 7.7667, timezone: "Africa/Algiers" },
  { nameAr: "سطيف", nameEn: "Setif", country: "DZ", lat: 36.1898, lon: 5.4108, timezone: "Africa/Algiers" },
  { nameAr: "باتنة", nameEn: "Batna", country: "DZ", lat: 35.5559, lon: 6.1741, timezone: "Africa/Algiers" },
  { nameAr: "تلمسان", nameEn: "Tlemcen", country: "DZ", lat: 34.8783, lon: -1.315, timezone: "Africa/Algiers" },
  { nameAr: "بجاية", nameEn: "Bejaia", country: "DZ", lat: 36.7509, lon: 5.0567, timezone: "Africa/Algiers" },
  { nameAr: "غرداية", nameEn: "Ghardaia", country: "DZ", lat: 32.4909, lon: 3.6735, timezone: "Africa/Algiers" },
  { nameAr: "ورقلة", nameEn: "Ouargla", country: "DZ", lat: 31.9493, lon: 5.325, timezone: "Africa/Algiers" },
  { nameAr: "تمنراست", nameEn: "Tamanrasset", country: "DZ", lat: 22.785, lon: 5.5228, timezone: "Africa/Algiers" },
  { nameAr: "تونس", nameEn: "Tunis", country: "TN", lat: 36.8065, lon: 10.1815, timezone: "Africa/Tunis" },
  { nameAr: "الرباط", nameEn: "Rabat", country: "MA", lat: 34.0209, lon: -6.8416, timezone: "Africa/Casablanca" },
  { nameAr: "الدار البيضاء", nameEn: "Casablanca", country: "MA", lat: 33.5731, lon: -7.5898, timezone: "Africa/Casablanca" },
  { nameAr: "القاهرة", nameEn: "Cairo", country: "EG", lat: 30.0444, lon: 31.2357, timezone: "Africa/Cairo" },
  { nameAr: "الرياض", nameEn: "Riyadh", country: "SA", lat: 24.7136, lon: 46.6753, timezone: "Asia/Riyadh" },
  { nameAr: "مكة المكرمة", nameEn: "Makkah", country: "SA", lat: 21.3891, lon: 39.8579, timezone: "Asia/Riyadh" },
  { nameAr: "المدينة المنورة", nameEn: "Madinah", country: "SA", lat: 24.5247, lon: 39.5692, timezone: "Asia/Riyadh" },
  { nameAr: "دبي", nameEn: "Dubai", country: "AE", lat: 25.2048, lon: 55.2708, timezone: "Asia/Dubai" },
  { nameAr: "الدوحة", nameEn: "Doha", country: "QA", lat: 25.2854, lon: 51.531, timezone: "Asia/Qatar" },
  { nameAr: "عمّان", nameEn: "Amman", country: "JO", lat: 31.9454, lon: 35.9284, timezone: "Asia/Amman" },
  { nameAr: "باريس", nameEn: "Paris", country: "FR", lat: 48.8566, lon: 2.3522, timezone: "Europe/Paris" },
  { nameAr: "لندن", nameEn: "London", country: "GB", lat: 51.5072, lon: -0.1276, timezone: "Europe/London" },
  { nameAr: "إسطنبول", nameEn: "Istanbul", country: "TR", lat: 41.0082, lon: 28.9784, timezone: "Europe/Istanbul" },
];

export interface CalculatedPrayerTimes {
  date: string;
  timezone: string;
  method: string;
  fajr: string;
  tomorrowFajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  raw: Record<"fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha", string>; // ISO strings
}

function getMethodParams(method: PrayerSettings["method"]) {
  switch (method) {
    case "Egyptian":
      return CalculationMethod.Egyptian();
    case "UmmAlQura":
      return CalculationMethod.UmmAlQura();
    case "Karachi":
      return CalculationMethod.Karachi();
    case "NorthAmerica":
      return CalculationMethod.NorthAmerica();
    case "Dubai":
      return CalculationMethod.Dubai();
    case "Qatar":
      return CalculationMethod.Qatar();
    case "Kuwait":
      return CalculationMethod.Kuwait();
    case "Morocco":
    case "Tunisia":
    case "MuslimWorldLeague":
    default:
      return CalculationMethod.MuslimWorldLeague();
  }
}

function formatClock(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  }
}

export function calculatePrayerTimes(
  dateIso: string,
  latitude: number,
  longitude: number,
  timezone: string,
  settings: PrayerSettings
): CalculatedPrayerTimes {
  const coords = new Coordinates(latitude, longitude);
  const params = getMethodParams(settings.method);
  params.madhab = settings.madhab === "Hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  params.adjustments = {
    ...params.adjustments,
    fajr: settings.adjustments.fajr,
    dhuhr: settings.adjustments.dhuhr,
    asr: settings.adjustments.asr,
    maghrib: settings.adjustments.maghrib,
    isha: settings.adjustments.isha,
  };

  const dateObj = parseISODate(dateIso);
  const pt = new PrayerTimes(coords, dateObj, params);
  const tomorrow = new PrayerTimes(coords, parseISODate(addDays(dateIso, 1)), params);

  return {
    date: dateIso,
    timezone,
    method: settings.method,
    fajr: formatClock(pt.fajr, timezone),
    tomorrowFajr: formatClock(tomorrow.fajr, timezone),
    sunrise: formatClock(pt.sunrise, timezone),
    dhuhr: formatClock(pt.dhuhr, timezone),
    asr: formatClock(pt.asr, timezone),
    maghrib: formatClock(pt.maghrib, timezone),
    isha: formatClock(pt.isha, timezone),
    raw: {
      fajr: pt.fajr.toISOString(),
      sunrise: pt.sunrise.toISOString(),
      dhuhr: pt.dhuhr.toISOString(),
      asr: pt.asr.toISOString(),
      maghrib: pt.maghrib.toISOString(),
      isha: pt.isha.toISOString(),
    },
  };
}

export interface NextPrayerInfo {
  key: "fajr" | "dhuhr" | "asr" | "maghrib" | "isha";
  labelAr: string;
  time: string;
  minutesRemaining: number;
  countdownAr: string;
}

const FARD_LABELS: { key: NextPrayerInfo["key"]; labelAr: string }[] = [
  { key: "fajr", labelAr: "الفجر" },
  { key: "dhuhr", labelAr: "الظهر" },
  { key: "asr", labelAr: "العصر" },
  { key: "maghrib", labelAr: "المغرب" },
  { key: "isha", labelAr: "العشاء" },
];

export function formatPrayerCountdownAr(totalMinutes: number): string {
  const m = Math.max(0, Math.round(totalMinutes));
  if (m === 0) return "حان الآن";
  if (m < 60) return `بعد ${m} دقيقة`;
  const hours = Math.floor(m / 60);
  const rem = m % 60;
  if (rem === 0) return hours === 1 ? "بعد ساعة" : `بعد ${hours} ساعات`;
  return `بعد ${hours} س و${rem} د`;
}

export function getNextPrayerInfo(
  times: CalculatedPrayerTimes,
  now: Date = new Date(),
  timezone?: string
): NextPrayerInfo {
  const tz = timezone || times.timezone || "Africa/Algiers";
  const nowClock = formatClock(now, tz);
  const toMin = (hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const nowMin = toMin(nowClock);

  for (const item of FARD_LABELS) {
    const t = times[item.key];
    const targetMin = toMin(t);
    if (targetMin > nowMin) {
      const diff = targetMin - nowMin;
      return {
        key: item.key,
        labelAr: item.labelAr,
        time: t,
        minutesRemaining: diff,
        countdownAr: formatPrayerCountdownAr(diff),
      };
    }
  }

  // After Isha -> next prayer is tomorrow's Fajr
  const fajrMin = toMin(times.tomorrowFajr);
  const diff = 24 * 60 - nowMin + fajrMin;
  return {
    key: "fajr",
    labelAr: "الفجر",
    time: times.tomorrowFajr,
    minutesRemaining: diff,
    countdownAr: formatPrayerCountdownAr(diff),
  };
}
