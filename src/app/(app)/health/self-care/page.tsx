"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, ChevronLeft, Heart, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, Field, Input, ProgressBar, Select, Textarea } from "@/components/ui/Primitives";
import { diaryImage, Sticker, type StickerName } from "@/components/ui/DiaryArt";
import { triggerCelebration } from "@/components/ui/CelebrationHost";
import { formatDateLocalized, toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import type { CareRoutine } from "@/types/models";
import styles from "./self-care.module.css";

type RoutineType = CareRoutine["routineType"];

const types: Record<RoutineType, { label: string; art: StickerName }> = {
  skincare_am: { label: "العناية الصباحية بالبشرة", art: "lotion" },
  skincare_pm: { label: "العناية المسائية بالبشرة", art: "moon" },
  hair_care: { label: "عناية بالشعر", art: "bow" },
  weekly_self_care: { label: "عناية أسبوعية", art: "tea" },
  hygiene: { label: "نظافة شخصية", art: "tulips" },
  product: { label: "منتج وتذكير", art: "alarm" },
  appointment: { label: "موعد عناية", art: "calendar" },
};

type Draft = {
  original?: CareRoutine;
  routineType: RoutineType;
  title: string;
  steps: string;
};

const ideas: Draft[] = [
  { routineType: "skincare_am", title: "إشراقة الصباح", steps: "تنظيف الوجه\nترطيب البشرة\nواقي الشمس" },
  { routineType: "skincare_pm", title: "عناية المساء", steps: "إزالة المكياج\nغسل الوجه\nترطيب البشرة" },
  { routineType: "hair_care", title: "وقت لشعري", steps: "فكّ التشابك بلطف\nترطيب الأطراف\nتسريح الشعر" },
  { routineType: "weekly_self_care", title: "جلسة استرخاء", steps: "تحضير مشروبي المفضّل\nإبعاد الهاتف\nقراءة بضع صفحات" },
];

export default function SelfCarePage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const today = toISODate(new Date(), profile.timezone);
  const routines = data.careRoutines;
  const completed = routines.filter(r => r.completedDates.includes(today)).length;
  const [draft, setDraft] = useState<Draft | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft?.title.trim()) return;
    const now = new Date().toISOString();
    const previous = draft.original;
    await upsertItem("careRoutines", {
      ...previous,
      id: previous?.id ?? uid(),
      userId: profile.id,
      routineType: draft.routineType,
      title: draft.title.trim(),
      steps: draft.steps.split("\n").map(s => s.trim()).filter(Boolean).map((text, i) => ({
        id: previous?.steps[i]?.id ?? uid(), text,
      })),
      schedule: previous?.schedule ?? "",
      notes: previous?.notes ?? "",
      completedDates: previous?.completedDates ?? [],
      createdAt: previous?.createdAt ?? now,
      updatedAt: now,
    });
    setDraft(null);
    notify(previous ? "حُفظت تعديلاتكِ." : "أُضيف روتينكِ الجديد.");
  }

  async function toggleToday(routine: CareRoutine) {
    const dates = routine.completedDates;
    const done = dates.includes(today);
    await upsertItem("careRoutines", {
      ...routine,
      completedDates: done ? dates.filter(date => date !== today) : [...dates, today],
    });
    if (!done && completed + 1 === routines.length) triggerCelebration();
  }

  return (
    <div className={styles.care}>
      <div className={styles.top}>
        <Link href="/health"><ChevronLeft size={17} className="rtl:rotate-180" />صحّتي وعافيتي</Link>
        <time dateTime={today}>{formatDateLocalized(today, profile.preferredLanguage, { weekday: "long", day: "numeric", month: "long" })}</time>
      </div>

      <header className={styles.cover}>
        <img src={diaryImage("beauty")} alt="" />
        <div>
          <h1>روتين عنايتي</h1>
          <p>لحظات صغيرة لي وحدي <Heart size={14} fill="currentColor" aria-hidden="true" /></p>
          <button onClick={() => setDraft({ title: "", routineType: "skincare_am", steps: "" })}>
            <Plus size={18} aria-hidden="true" />إضافة روتين
          </button>
        </div>
      </header>

      {routines.length > 0 && (
        <section aria-labelledby="today-title">
          <div className={styles.summary}>
            <Sticker name={completed === routines.length ? "grateful" : "happy"} />
            <div>
              <div className={styles.line}>
                <h2 id="today-title">عنايتي اليوم</h2>
                <span role="status">{completed === routines.length ? "أكملتِ روتيناتكِ!" : `${completed} من ${routines.length}`}</span>
              </div>
              <ProgressBar label="إنجاز روتينات اليوم" value={100 * completed / routines.length} />
            </div>
          </div>
          <div className={styles.list}>
            {routines.map(r => {
              const done = r.completedDates.includes(today);
              return (
                <article className={styles.routine} data-done={done} key={r.id}>
                  <div className={styles.line}>
                    <Sticker name={types[r.routineType].art} />
                    <div className={styles.name}>
                      <small>{types[r.routineType].label}</small>
                      <h3 dir="auto">{r.title}</h3>
                    </div>
                    <button className={styles.edit} aria-label={`تعديل ${r.title}`} onClick={() => setDraft({
                      original: r, title: r.title, routineType: r.routineType,
                      steps: r.steps.map(step => step.text).join("\n"),
                    })}><Pencil size={17} /></button>
                  </div>
                  {r.steps.length > 0 && (
                    <ol>{r.steps.map(step => <li key={step.id}><bdi>{step.text}</bdi></li>)}</ol>
                  )}
                  <button className={styles.complete} aria-pressed={done} aria-label={`تسجيل اليوم لروتين ${r.title}`} onClick={() => toggleToday(r)}>
                    {done ? <Check size={18} /> : <Heart size={17} />}
                    {done ? "تمّ اليوم" : "تسجيل اليوم"}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section className={styles.ideas} aria-labelledby="ideas-title">
        <h2 id="ideas-title"><Sparkles size={20} aria-hidden="true" />أفكار لروتينكِ</h2>
        <p>اختاري فكرة وعدّلي خطواتها على ذوقكِ.</p>
        <div className={styles.grid}>
          {ideas.map(idea => (
            <button key={idea.routineType} data-type={idea.routineType} onClick={() => setDraft(idea)} aria-haspopup="dialog">
              <Plus size={16} aria-hidden="true" />
              <Sticker name={types[idea.routineType].art} />
              <strong>{idea.title}</strong>
              <span>{idea.steps.split("\n").join("، ")}</span>
            </button>
          ))}
        </div>
      </section>

      <BottomSheet open={!!draft} onClose={() => setDraft(null)} title={draft?.original ? "تعديل الروتين" : "إضافة روتين"}>
        {draft && (
          <form onSubmit={save} className={styles.form}>
            <div className={styles.line}>
              <Sticker name={types[draft.routineType].art} />
              <Field label="نوع العناية" className="min-w-0 flex-1">
                <Select value={draft.routineType} onChange={e => setDraft({ ...draft, routineType: e.target.value as RoutineType })}>
                  {Object.entries(types).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="اسم الروتين">
              <Input required value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="مثلاً، روتين الترطيب المسائي" />
            </Field>
            <Field label="الخطوات (كل خطوة في سطر)">
              <Textarea rows={4} value={draft.steps} onChange={e => setDraft({ ...draft, steps: e.target.value })} placeholder={"غسل الوجه\nترطيب البشرة"} />
            </Field>
            <div className={styles.line}>
              <Button type="submit" disabled={!draft.title.trim()} className="flex-1 text-base">
                {draft.original ? <Check size={18} /> : <Plus size={18} />}
                {draft.original ? "حفظ التعديلات" : "إضافة روتين"}
              </Button>
              {draft.original && <button type="button" className={styles.remove} onClick={() => {
                if (!draft.original) return;
                removeItem("careRoutines", draft.original.id, true);
                setDraft(null);
              }}><Trash2 size={17} />حذف</button>}
            </div>
          </form>
        )}
      </BottomSheet>
    </div>
  );
}
