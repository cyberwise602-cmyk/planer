import type { StickerName } from "@/components/ui/DiaryArt";
import type { LifeRecord } from "@/types/models";

export const notebooks: { id: string; title: string; art: StickerName; subject: string; fields: string[] }[] = [
  {
    id: "glow",
    title: "رحلة العناية",
    art: "lotion",
    subject: "تغيير هذا الشهر",
    fields: ["عناية بالبشرة", "حركة ونشاط", "وقت لنفسي", "تقدّمي"],
  },
  {
    id: "looks",
    title: "خزانتي",
    art: "bag",
    subject: "اسم الإطلالة",
    fields: ["القطع والألوان", "المناسبة", "إكسسوارات"],
  },
  {
    id: "home",
    title: "منزلي",
    art: "tulips",
    subject: "مهمة التنظيف",
    fields: ["الغرفة", "التكرار", "المستلزمات"],
  },
  {
    id: "school",
    title: "دراستي",
    art: "books",
    subject: "المادة أو الامتحان",
    fields: ["النوع", "الوقت", "العلامة من 20", "المعامل", "خطّة المراجعة"],
  },
  {
    id: "career",
    title: "حياتي المهنية",
    art: "planner",
    subject: "الوظيفة أو المهارة",
    fields: ["المؤسسة", "مرحلة الطلب", "المقابلة", "الخطوة التالية"],
  },
  {
    id: "trip",
    title: "رحلاتي",
    art: "suitcase",
    subject: "الوجهة",
    fields: ["تاريخ العودة", "الحجوزات", "الميزانية", "قائمة الحقيبة"],
  },
  {
    id: "occasions",
    title: "مناسباتي",
    art: "bow",
    subject: "المناسبة",
    fields: ["صاحبة المناسبة", "فكرة الهدية", "الميزانية"],
  },
  {
    id: "watch",
    title: "وقت الترفيه",
    art: "tea",
    subject: "فيلم أو مسلسل أو أنمي",
    fields: ["الموسم والحلقة", "تقييمي من 5", "انطباعي"],
  },
  {
    id: "recipes",
    title: "وصفاتي",
    art: "bowl",
    subject: "اسم الطبق",
    fields: ["عدد الحصص", "المكونات", "طريقة التحضير"],
  },
  {
    id: "growth",
    title: "تطوير ذاتي",
    art: "target",
    subject: "تحدّي شخصي",
    fields: ["عادة أودّ تغييرها", "البديل", "خطوة تبني ثقتي"],
  },
  {
    id: "friends",
    title: "أحبّتي",
    art: "letter",
    subject: "الاسم",
    fields: ["آخر لقاء", "موعد التواصل", "فكرة نشاركها"],
  },
  {
    id: "medical",
    title: "ملفّي الصحي",
    art: "bottle",
    subject: "الموعد أو الفحص",
    fields: ["الطبيب", "الوقت", "الأدوية", "التحاليل"],
  },
  {
    id: "savings",
    title: "تحدّي الادّخار بالدينار",
    art: "savings",
    subject: "اسم التحدّي",
    fields: ["الهدف بالدينار", "المبلغ المدّخر"],
  },
  {
    id: "eid",
    title: "تحضيرات العيد",
    art: "lantern",
    subject: "لباس أو حلوى أو هدية",
    fields: ["الميزانية", "التكلفة", "المستلزمات"],
  },
  {
    id: "wedding",
    title: "دفتر العروسة",
    art: "purse",
    subject: "جهاز أو حجز أو تجهيز",
    fields: ["المحل", "الميزانية", "التكلفة", "التسبيق", "المستلزمات"],
  },
];
export const schoolTypes = ["حصة", "مراجعة", "اختبار", "بكالوريا", "شهادة التعليم المتوسط", "عطلة مدرسية"];
export function notebookSummary(section: string, rows: LifeRecord[]) {
  const total = (key: string) => rows.reduce((n, r) => n + (Number(r.values[key]) || 0), 0);
  if (section === "school") {
    const grades = rows.filter((r) => r.values["العلامة من 20"]?.trim());
    const weight = (r: LifeRecord) => Number(r.values["المعامل"]) || 1;
    if (grades.length)
      return (
        "المعدّل الموزون " +
        (
          grades.reduce((n, r) => n + Number(r.values["العلامة من 20"]) * weight(r), 0) /
          grades.reduce((n, r) => n + weight(r), 0)
        ).toFixed(2) +
        " / 20"
      );
  }
  if (section === "savings")
    return "ادّخرتِ " + total("المبلغ المدّخر") + " من " + total("الهدف بالدينار") + " دج";
  if (["eid", "wedding"].includes(section))
    return (
      "التكلفة " +
      total("التكلفة") +
      " دج · المتبقّي من الميزانية " +
      (total("الميزانية") - total("التكلفة")) +
      " دج"
    );
  return rows.filter((r) => r.done).length + " من " + rows.length + " مكتملة";
}
