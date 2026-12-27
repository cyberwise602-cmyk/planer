import React from "react";
import type { MOOD_OPTIONS } from "@/lib/constants";

export const stationery = {
  bow: "فيونكة", planner: "دفتر المهام", tulips: "باقة توليب", bottle: "قارورة الماء",
  tea: "قهوتي", moon: "ليلة هادئة", calendar: "موعد", camera: "كاميرا",
  savings: "حصّالة", books: "كتبي", lantern: "فانوس", target: "هدفي",
  shoes: "حركة", mask: "نوم", lotion: "عناية", bowl: "فطور",
  beads: "مسبحة", quran: "مصحف", mosque: "مسجد", mat: "سجادة",
  hourglass: "ساعة رملية", alarm: "منبّه", suitcase: "سفر", ink: "حبر",
  purse: "محفظة", calculator: "حاسبة", coins: "نقود", bag: "تسوّق",
  letter: "رسالة", berries: "فراولة", basket: "سلّتي", trophy: "إنجاز",
};

// The keys are also the sticker IDs stored in memories and vision boards.
export const smallDrawings = {
  "classic/leaf": "غصن زيتون",
  "classic/bloom": "زهرة لوتس",
  "classic/tulip": "توليب ذهبي",
  "classic/lavender": "خزامى",
  "classic/crescent": "هلال",
  "classic/lantern": "فانوس",
  "classic/stamp": "ختم شمعي",
  "classic/book": "دفتر مفتوح",
  "classic/cup": "فنجان دافئ",
} as const;

export type StickerName = keyof typeof stationery | keyof typeof smallDrawings | typeof MOOD_OPTIONS[number]["key"];
export const diaryImage = (name: string) => `/illustrations/diary/${name}.webp`;

export function Sticker({ name, className = "" }: { name: StickerName; className?: string }) {
  return <img className={`diary-sticker ${className}`} src={diaryImage(name)} width="64" height="64" loading="lazy" decoding="async" alt="" draggable={false} />;
}

// Covers and small cutouts are independent, so tools can keep a compact heading.
export const AREA_STICKERS: Record<string, StickerName> = {
  faith: "quran", health: "shoes", mental_wellness: "tea", family: "camera",
  relationships: "letter", work: "planner", education: "books", finance: "savings",
  personal_development: "target", hobbies: "ink", travel: "suitcase", self_care: "lotion",
};

export const chapterStickers: Record<string, StickerName> = {
  goals: "trophy", habits: "berries", tasks: "planner", calendar: "calendar",
  learning: "books", journal: "letter", "mood-garden": "happy", gratitude: "grateful",
  finance: "purse", "finance/budgets": "calculator", "finance/savings": "savings",
  "finance/envelopes": "letter", "finance/transactions": "coins",
  "health/exercise": "shoes", "health/self-care": "lotion", "health/sleep": "mask",
  "health/cycle": "calendar", "health/water": "berries", health: "tulips",
  "spiritual/dua": "ink", "spiritual/tasbih": "beads", "spiritual/quran": "quran",
  "spiritual/adhkar": "beads", profile: "bow", dashboard: "planner",
  ramadan: "lantern", notes: "ink", achievements: "trophy", memories: "camera",
  "future-letters": "letter", library: "tea", "vision-board": "camera",
  challenges: "target", projects: "books", reminders: "alarm", notifications: "alarm",
  countdowns: "suitcase", stickers: "bow", templates: "planner", shopping: "bag",
  "dates-with-myself": "tea", focus: "hourglass", documents: "suitcase", reviews: "planner",
  "planner/daily": "planner", "planner/weekly": "calendar", "planner/monthly": "tulips",
  "planner/quarterly": "target", "planner/yearly": "trophy",
  settings: "bow", "settings/themes": "tulips", "settings/privacy": "letter",
  "settings/subscription": "trophy", "settings/export": "books", help: "letter",
  analytics: "calculator", ai: "planner", wrapped: "trophy", ritual: "tea",
};

export const emptyStickers: Record<string, StickerName> = {
  calendar: "tea", "health/self-care": "tulips", "health/sleep": "moon",
  "health/exercise": "bottle", memories: "letter", "future-letters": "ink",
  "dates-with-myself": "berries", "spiritual/dua": "beads", "spiritual/quran": "mosque",
  notes: "letter", projects: "planner", learning: "trophy", "vision-board": "tulips",
  "finance/savings": "coins", "finance/budgets": "purse", "finance/transactions": "calculator",
  gratitude: "tulips", reviews: "ink", achievements: "excited", search: "books",
};

export const chapterScenes: Record<string, string> = {
  "health/sleep": "bedroom", "health/self-care": "beauty", "health/exercise": "terrace",
  "dates-with-myself": "morning", "future-letters": "wishes", memories: "snapshots",
  challenges: "summit", learning: "shelf", library: "shelf",
  projects: "desk", notes: "desk", reviews: "morning", "spiritual/dua": "evening",
  "vision-board": "snapshots", shopping: "market", wrapped: "wishes",
  "planner/daily": "desk", "planner/weekly": "morning", "planner/monthly": "garden",
  "planner/quarterly": "summit", "finance/savings": "budget", ramadan: "evening",
};

export function Keepsake({ scene, sticker }: { scene: string; sticker?: StickerName }) {
  return (
    <div className="keepsake" aria-hidden="true">
      <img className="snapshot" src={diaryImage(scene)} width="400" height="400" loading="lazy" decoding="async" alt="" />
      {sticker && <Sticker name={sticker}/>}
    </div>
  );
}
