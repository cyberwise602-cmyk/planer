"use client";

import React, { useState } from "react";
import { Check, ChevronDown, ChevronLeft, ListChecks, Search, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, Field, Input, PageHeader } from "@/components/ui/Primitives";
import { diaryImage, Sticker } from "@/components/ui/DiaryArt";
import { formatDateLocalized, normalizeArabic, toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import styles from "./templates.module.css";

const TEMPLATE_CATALOG = [
  { id: "tpl-daily", scene: "morning", cat: "يومي", title: "روتين صباح هادئ", desc: "3 مهام لطيفة لبدء اليوم بتركيز.", tasks: ["ترتيب السرير وكوب ماء", "تحديد أهم 3 أولويات", "10 دقائق هدوء وتخطيط"] },
  { id: "tpl-weekly", scene: "desk", cat: "أسبوعي", title: "مراجعة أسبوعية منظمة", desc: "خطوات عملية لإغلاق الأسبوع وبدء التالي.", tasks: ["مراجعة المهام المكتملة", "ترتيب مواعيد الأسبوع القادم", "تحديد موعد شخصي مع نفسي"] },
  { id: "tpl-student", scene: "sand", cat: "طلاب", title: "خطة المذاكرة الأسبوعية", desc: "تقسيم المواد ومراجعة الدروس دون ضغط.", tasks: ["حصر الدروس المطلوبة", "جلستا تركيز عميق", "حل تمارين مراجعة"] },
  { id: "tpl-business", scene: "market", cat: "أعمال", title: "تخطيط مشروع صغير", desc: "من الفكرة إلى أول عميل.", tasks: ["توضيح المشكلة والحل", "تقدير التكلفة والتسعير", "تجربة أولية مع 3 مهتمين"] },
  { id: "tpl-finance", scene: "budget", cat: "مالية", title: "إعادة ضبط الميزانية الشهرية", desc: "وضوح كامل للدخل والمصاريف والادخار.", tasks: ["تسجيل الدخل الثابت", "تحديد سقف المصاريف الأساسية", "تخصيص نسبة الادخار"] },
  { id: "tpl-islamic", scene: "dusk", cat: "روحاني", title: "بداية أسبوع إيماني هادئ", desc: "عادات روحية بسيطة ومستدامة.", tasks: ["تثبيت ورد القرآن اليومي", "تدوين دعاء خاص", "تخصيص صدقة أسبوعية"] },
  { id: "tpl-ramadan", scene: "evening", cat: "رمضان", title: "استعداد لطيف لرمضان", desc: "تحضيرات روحية وعائلية ومالية.", tasks: ["تحديد خطة الختمة", "إعداد قائمة الوجبات الأساسية", "تخصيص ميزانية رمضان"] },
  { id: "tpl-fitness", scene: "terrace", cat: "صحة", title: "بداية نشاط بدني خفيف", desc: "استعادة الحركة بلطف طوال الأسبوع.", tasks: ["مشي 20 دقيقة × 3 مرات", "تمارين تمدد صباحية", "تنظيم وقت النوم"] },
  { id: "tpl-selfcare", scene: "beauty", cat: "عناية", title: "أمسية راحة وتجديد", desc: "إغلاق الأسبوع بعناية ذاتية.", tasks: ["إيقاف الإشعارات ساعة قبل النوم", "روتين عناية مسائي", "قراءة صفحات هادئة"] },
  { id: "tpl-reading", scene: "shelf", cat: "قراءة", title: "خطة كتاب واحد شهريًا", desc: "قسّمي الكتاب إلى أجزاء مريحة.", tasks: ["اختيار الكتاب", "قراءة 15 صفحة يوميًا", "تلخيص 3 أفكار مستفادة"] },
  { id: "tpl-travel", scene: "summit", cat: "سفر", title: "قائمة تحضير رحلة", desc: "كل ما تحتاجينه قبل السفر.", tasks: ["التأكد من الوثائق والحجوزات", "تحديد ميزانية الرحلة", "تحضير قائمة الأمتعة"] },
  { id: "tpl-content", scene: "snapshots", cat: "صنّاع محتوى", title: "أسبوع صناعة محتوى", desc: "أفكار، كتابة، نشر، وتفاعل.", tasks: ["عصف ذهني لـ 5 أفكار", "كتابة مسودة المحتوى", "المراجعة والجدولة"] },
];

type Template = (typeof TEMPLATE_CATALOG)[number];
const categories = Array.from(new Set(TEMPLATE_CATALOG.map(t => t.cat)));

function taskDescription(template: Template) {
  return `مُضافة من قالب: ${template.title}`;
}

export default function TemplatesPage() {
  const { profile, data, upsertItem, notify } = useApp();
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState<Template | null>(null);
  const [applied, setApplied] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState("");
  const [choices, setChoices] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const search = normalizeArabic(query);
  const list = TEMPLATE_CATALOG.filter(t =>
    (!category || t.cat === category) &&
    (!search || [t.title, t.cat, t.desc, ...t.tasks].some(field => normalizeArabic(field).includes(search)))
  );

  const existing = new Set(preview ? data.tasks
    .filter(t => !t.deletedAt && t.dueDate === dueDate && t.description === taskDescription(preview))
    .map(t => t.title) : []);
  const selected = preview?.tasks.filter(title => choices[title] ?? !existing.has(title)) ?? [];

  function openPreview(template: Template) {
    setDueDate(toISODate(new Date(), profile.timezone));
    setChoices({});
    setError("");
    setPreview(template);
  }

  function clearFilters() {
    setQuery("");
    setCategory("");
  }

  async function applyTemplate(event: React.FormEvent) {
    event.preventDefault();
    if (!preview || !dueDate || !selected.length || saving) return;
    setSaving(true);
    setError("");
    const now = new Date().toISOString();
    try {
      // New tasks are prepended, so insert backwards to keep the preview order.
      for (const title of [...selected].reverse()) {
        await upsertItem("tasks", {
          id: uid(),
          userId: profile.id,
          title,
          description: taskDescription(preview),
          dueDate,
          priority: "medium",
          status: "todo",
          isTopThree: false,
          category: preview.cat,
          tags: [preview.cat],
          subtasks: [],
          notes: "",
          createdAt: now,
          updatedAt: now,
        });
      }
      setApplied(preview.id);
      setPreview(null);
      notify(`أُضيفت المهام المحدّدة إلى يوم ${formatDateLocalized(dueDate)}.`);
    } catch {
      setChoices({});
      setError("تعذّر إكمال الحفظ. راجعي المهام المضافة قبل المحاولة مجددًا.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="مكتبة القوالب" subtitle="اختاري قالبًا وحدّدي المهام التي تناسبكِ." />

      <div className={styles.toolbar}>
        <div className={`field-frame ${styles.search}`}>
          <Search size={18} aria-hidden />
          <input
            aria-label="البحث في القوالب والمهام"
            placeholder="ابحثي عن قالب…"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" aria-label="مسح البحث" onClick={() => setQuery("")}>
              <X size={17} />
            </button>
          )}
        </div>
        <div className={styles.category}>
          <select aria-label="تصفية حسب الفئة" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">كل الفئات</option>
            {categories.map(cat => <option key={cat}>{cat}</option>)}
          </select>
          <ChevronDown size={16} aria-hidden />
        </div>
      </div>

      <div className="spread gap-2">
        <h2 className="text-base font-extrabold" aria-live="polite">
          {search ? "نتائج البحث" : category || "كل القوالب"}
          <span className="ms-2 rounded-full bg-surface-alt px-2.5 text-sm font-bold text-primary">{list.length}</span>
        </h2>
        {(search || category) && list.length > 0 && (
          <button type="button" className="min-h-10 text-sm font-bold text-primary" onClick={clearFilters}>عرض الكل</button>
        )}
      </div>

      {list.length > 0 ? (
        <div className={styles.grid}>
          {list.map(template => (
            <button
              key={template.id}
              type="button"
              className={styles.card}
              aria-haspopup="dialog"
              aria-label={`معاينة قالب ${template.title}، ${template.tasks.length} مهام${applied === template.id ? "، تم التطبيق" : ""}`}
              onClick={() => openPreview(template)}
            >
              <span className={styles.cover}>
                <img src={diaryImage(template.scene)} alt="" width={400} height={240} draggable={false} />
                <span>{template.cat}</span>
              </span>
              <strong>{template.title}</strong>
              <span className={styles.meta}>
                {applied === template.id ? (
                  <b className="inline-flex items-center gap-1 text-success"><Check size={15} /> تم التطبيق</b>
                ) : (
                  <><ListChecks size={16} aria-hidden /> {template.tasks.length} مهام</>
                )}
                <span>معاينة <ChevronLeft size={15} className="ltr:rotate-180" aria-hidden /></span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <Sticker name="planner" className="size-24" />
          <p role="status" className="text-sm text-muted">لم نجد قالبًا يطابق بحثكِ.</p>
          <Button variant="secondary" onClick={clearFilters}>عرض كل القوالب</Button>
        </div>
      )}

      <BottomSheet open={!!preview} title={preview?.title ?? "معاينة القالب"} onClose={() => !saving && setPreview(null)}>
        {preview && (
          <form onSubmit={applyTemplate} className="space-y-4">
            <div className={styles.intro}>
              <img src={diaryImage(preview.scene)} alt="" />
              <div>
                <p className="text-xs font-bold text-primary">{preview.cat}</p>
                <p className="mt-1 text-sm leading-relaxed">{preview.desc}</p>
              </div>
            </div>
            <Field label="تاريخ المهام">
              <Input required disabled={saving} type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </Field>
            <fieldset className={styles.tasks} disabled={saving}>
              <legend>اختاري المهام <bdi dir="ltr">{selected.length} / {preview.tasks.length}</bdi></legend>
              {preview.tasks.map(title => (
                <label key={title}>
                  <input
                    type="checkbox"
                    checked={selected.includes(title)}
                    onChange={e => setChoices({ ...choices, [title]: e.target.checked })}
                  />
                  <span>{title}</span>
                  {existing.has(title) && <small><Check size={14} /> مضافة</small>}
                </label>
              ))}
            </fieldset>
            {existing.size > 0 && (
              <p className="text-xs leading-relaxed text-muted">تحديد مهمة مضافة لهذا التاريخ سيُنشئ نسخة أخرى منها.</p>
            )}
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <Button type="submit" className="w-full font-bold" disabled={!selected.length || !dueDate || saving}>
              <ListChecks size={18} />
              {saving ? "جارٍ الإضافة…" : "إضافة المهام المحدّدة"}
            </Button>
          </form>
        )}
      </BottomSheet>
    </div>
  );
}
