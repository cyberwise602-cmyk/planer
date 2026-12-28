import { normalizeArabic } from "@/lib/domain/dates";
import { smallDrawings, stationery, type StickerName } from "@/components/ui/DiaryArt";
import type { JournalEntry, JournalTemplateType } from "@/types/models";

export const prompts: Record<JournalTemplateType, { label: string; hint: string; art: StickerName }> = {
  free: { label: "كتابة حرة", hint: "عزيزتي مذكّرتي، اليوم…", art: "classic/book" },
  brain_dump: { label: "تفريغ ذهني", hint: "ما الذي يشغل بالي؟", art: "ink" },
  circle_of_control: { label: "دائرة التحكم", hint: "كيف أخفّف الحمل عن نفسي؟", art: "classic/leaf" },
  emotional: { label: "مشاعر اليوم", hint: "كيف أشعر الآن؟ وماذا أحتاج؟", art: "classic/bloom" },
  morning: { label: "صباحية", hint: "بأيّ نيّة أفتح هذا اليوم؟", art: "classic/cup" },
  evening: { label: "مسائية", hint: "ما اللحظة التي أحببتها اليوم؟", art: "moon" },
  self_compassion: {
    label: "رفق بالنفس",
    hint: "كلمة طيّبة لنفسي كما أقولها لمن أحبّ…",
    art: "classic/lavender",
  },
  unsent_letter: { label: "رسالة غير مرسلة", hint: "لو استطعت قول كل شيء…", art: "letter" },
  lessons: { label: "درس تعلّمته", hint: "شيء أريد تذكّره لاحقًا…", art: "books" },
  boundaries: { label: "حدودي", hint: "متى أحتاج إلى قول لا؟", art: "bow" },
  difficult_day: { label: "يوم صعب", hint: "ما الذي أثقل قلبي اليوم؟", art: "tea" },
  rest_day: { label: "يوم راحة", hint: "ما الذي أعاد لي طاقتي؟", art: "tulips" },
  positive_memory: { label: "ذكرى سعيدة", hint: "لحظة أريد الاحتفاظ بها…", art: "camera" },
  weekly_reflection: { label: "حصيلة الأسبوع", hint: "ما أجمل ما في أسبوعي؟", art: "calendar" },
};
export const stamps = { ...smallDrawings, ...stationery };
export function drawing(entry: JournalEntry) {
  return entry.sticker && Object.hasOwn(stamps, entry.sticker)
    ? (entry.sticker as keyof typeof stamps)
    : (prompts[entry.templateType] ?? prompts.free).art;
}
export function controlLists(entry: JournalEntry) {
  const info = entry.structuredData;
  return [
    { label: "أشياء يمكنني التأثير فيها", values: info?.canControl ?? [] },
    { label: "أشياء أتركها خارج سيطرتي", values: info?.cannotControl ?? [] },
  ];
}
export function pagesNewestFirst(entries: JournalEntry[]) {
  return [...entries].sort(
    (a, b) => b.entryDate.localeCompare(a.entryDate) || b.createdAt.localeCompare(a.createdAt),
  );
}
export function matchesEntry(entry: JournalEntry, query: string) {
  if (!query) return true;
  return [
    entry.title,
    entry.content,
    entry.entryDate,
    prompts[entry.templateType]?.label,
    ...entry.tags,
    ...controlLists(entry).flatMap((list) => list.values),
  ].some((value) => value && normalizeArabic(value).includes(query));
}
