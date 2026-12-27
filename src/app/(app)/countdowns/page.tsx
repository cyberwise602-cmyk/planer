"use client";

import React, { useMemo, useState } from "react";
import { CalendarDays, Check, ChevronDown, Pin, Plus, Sparkles, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  BottomSheet,
  Button,
  Field,
  Input,
  PageHeader,
  Select,
} from "@/components/ui/Primitives";
import { Sticker, type StickerName } from "@/components/ui/DiaryArt";
import styles from "./countdowns.module.css";
import { triggerCelebration } from "@/components/ui/CelebrationHost";
import { addDays, formatDateLocalized, toISODate } from "@/lib/domain/dates";
import { HOLIDAYS_2027, countdownDayUnit, getCountdownStatus, type YearHoliday } from "@/lib/domain/holidays2027";
import { uid } from "@/lib/utils";
import type { CountdownEvent } from "@/types/models";

type Preset = Pick<CountdownEvent, "title" | "targetDate" | "category" | "color">;

function holidayPreset(h: YearHoliday): Preset {
  return {
    title: h.titleAr,
    targetDate: h.date,
    category: h.kind === "islamic" ? "islamic" : "celebration",
    color: h.color,
  };
}

// Older shortcuts saved different titles for the same three lunar dates.
const SHORTCUTS: Record<string, { label: string; sticker: StickerName; oldTitle: string }> = {
  "2027-02-08": { label: "رمضان", sticker: "lantern", oldTitle: "رمضان المبارك 2027 (تقديري)" },
  "2027-03-10": { label: "عيد الفطر", sticker: "moon", oldTitle: "عيد الفطر المبارك 2027" },
  "2027-05-17": { label: "عيد الأضحى", sticker: "mosque", oldTitle: "عيد الأضحى المبارك 2027" },
};

const PRESETS_2027: (Preset & { label: string; sticker: StickerName })[] = [
  ...HOLIDAYS_2027.filter(h => SHORTCUTS[h.date]).map(h => ({ ...holidayPreset(h), ...SHORTCUTS[h.date] })),
  { label: "الامتحانات", sticker: "books", title: "امتحانات نهاية السنة", targetDate: "2027-06-15", category: "exam", color: "#2C4E68" },
  { label: "عطلة الصيف", sticker: "suitcase", title: "عطلة الصيف والسفر", targetDate: "2027-07-15", category: "travel", color: "#C97654" },
  { label: "مشروعي", sticker: "target", title: "إطلاق مشروعي الشخصي", targetDate: "2027-09-01", category: "project", color: "#6B5878" },
];

const FILTERS = [
  { key: "all", label: "الكل" },
  { key: "national", label: "وطنية" },
  { key: "islamic", label: "دينية" },
  { key: "global", label: "عالمية" },
] as const;

const CATEGORY_LABELS: Record<CountdownEvent["category"], string> = {
  personal: "شخصي",
  exam: "امتحان / دراسة",
  travel: "سفر وعطلة",
  islamic: "مناسبة دينية",
  project: "مشروع",
  celebration: "احتفال / عيد ميلاد",
};

const SWATCHES = ["#1E4D40", "#2C4E68", "#9A6B2F", "#C97654", "#6B5878", "#A8566C"];

function DayCounter({ days }: { days: number }) {
  const smallLabel = ["اليوم", "غدًا", "بعد يومين"][days];
  return (
    <div className={styles.calendar}>
      {smallLabel ? <strong className="text-lg">{smallLabel}</strong> : (
        <>
          <strong className={styles.digits} style={{ fontSize: days > 999 ? "1.65rem" : undefined }}>{days}</strong>
          <span className="text-sm font-bold">{countdownDayUnit(days)}</span>
        </>
      )}
      <Sticker name="hourglass" className={styles.hourglass} />
    </div>
  );
}

export default function CountdownsPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const todayIso = toISODate(new Date(), profile.timezone);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [targetDate, setTargetDate] = useState(addDays(todayIso, 30));
  const [category, setCategory] = useState<CountdownEvent["category"]>("personal");
  const [color, setColor] = useState(SWATCHES[0]);
  const [notes, setNotes] = useState("");
  const [pinnedToHome, setPinnedToHome] = useState(true);

  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const { upcoming, past } = useMemo(() => {
    const sorted = data.countdowns
      .map(item => ({ item, st: getCountdownStatus(item.targetDate, todayIso) }))
      .sort((a, b) => a.st.daysLeft - b.st.daysLeft);
    return {
      upcoming: sorted.filter(({ st }) => st.daysLeft >= 0),
      past: sorted.filter(({ st }) => st.daysLeft < 0).reverse(),
    };
  }, [data.countdowns, todayIso]);

  const next = upcoming[0]?.item;
  const holiday = HOLIDAYS_2027.find(h => h.date >= todayIso);
  const featured = next ?? (holiday && holidayPreset(holiday));
  const holidays = HOLIDAYS_2027.filter(h => filter === "all" || h.kind === filter);

  function isTracked(p: Preset) {
    const oldTitle = p.category === "islamic" ? SHORTCUTS[p.targetDate]?.oldTitle : undefined;
    return data.countdowns.some(c =>
      c.targetDate === p.targetDate && (c.title === p.title || c.title === oldTitle)
    );
  }

  async function addPreset(p: Preset) {
    if (isTracked(p)) return;
    const now = new Date().toISOString();
    await upsertItem("countdowns", {
      id: uid(),
      userId: profile.id,
      title: p.title,
      targetDate: p.targetDate,
      category: p.category,
      color: p.color,
      notes: "",
      pinnedToHome: true,
      createdAt: now,
      updatedAt: now,
    });
    triggerCelebration(p.color);
    notify(`أُضيف عدّاد «${p.title}».`);
  }

  async function saveCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !targetDate) return;
    const now = new Date().toISOString();
    await upsertItem("countdowns", {
      id: uid(),
      userId: profile.id,
      title: title.trim(),
      targetDate,
      category,
      color,
      notes: notes.trim(),
      pinnedToHome,
      createdAt: now,
      updatedAt: now,
    });
    triggerCelebration(color);
    setTitle("");
    setNotes("");
    setSheetOpen(false);
    notify("أُضيف العدّ التنازلي بنجاح.");
  }

  function actions(item: CountdownEvent) {
    return (
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => upsertItem("countdowns", { ...item, pinnedToHome: !item.pinnedToHome })}
          aria-label={`تثبيت «${item.title}» في الرئيسية`}
          aria-pressed={item.pinnedToHome}
          title={item.pinnedToHome ? "إلغاء التثبيت" : "تثبيت في الرئيسية"}
          className="grid size-10 place-items-center rounded-full text-muted hover:bg-surface aria-pressed:bg-primary/10 aria-pressed:text-primary"
        >
          <Pin size={17} fill={item.pinnedToHome ? "currentColor" : "none"} />
        </button>
        <button
          type="button"
          onClick={() => removeItem("countdowns", item.id, true)}
          aria-label={`حذف «${item.title}»`}
          className="grid size-10 place-items-center rounded-full text-muted hover:bg-surface hover:text-danger"
        >
          <Trash2 size={17} />
        </button>
      </div>
    );
  }

  function countdownRow({ item, st }: (typeof upcoming)[number]) {
    return (
      <li key={item.id} className="flex items-center gap-2 py-3">
        <div className="min-w-0 flex-1 border-s-[3px] ps-3" style={{ borderColor: item.color }}>
          <p className="text-xs leading-relaxed text-muted">
            {CATEGORY_LABELS[item.category]} · <time dateTime={item.targetDate}>{formatDateLocalized(item.targetDate, "ar", { day: "numeric", month: "long", year: "numeric" })}</time>
          </p>
          <h3 className="my-1 font-bold">{item.title}</h3>
          {item.notes && <p className="mb-1 text-sm text-muted">{item.notes}</p>}
          <p className="text-sm font-bold text-primary">{st.labelAr}</p>
        </div>
        {actions(item)}
      </li>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="العدّ التنازلي"
        subtitle="مواعيدي وعطل 2027"
        action={
          <Button onClick={() => setSheetOpen(true)} className="rounded-full px-3 text-[13px] font-bold">
            <Plus size={17} /> عدّاد جديد
          </Button>
        }
      />

      {featured && (
        <section className={styles.feature}>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 text-xs font-bold text-primary">
              <span className="size-2 rounded-full" style={{ backgroundColor: featured.color }} />
              {next ? `أقرب مواعيدي · ${CATEGORY_LABELS[next.category]}` : "أقرب مناسبة"}
            </p>
            <h2 className="mt-2 font-editorial text-2xl font-bold leading-snug sm:text-3xl">{featured.title}</h2>
            <time dateTime={featured.targetDate} className="mt-1 block text-[13px] text-muted">
              {formatDateLocalized(featured.targetDate)}
            </time>
            {next?.notes && <p className="mt-2 text-sm">{next.notes}</p>}
            <div className="mt-3">
              {next ? actions(next) : (
                <Button size="sm" onClick={() => addPreset(featured)} className="min-h-10 rounded-full bg-surface font-bold text-primary shadow-sm">
                  <Plus size={16} /> إضافة لعدّاداتي
                </Button>
              )}
            </div>
          </div>
          <DayCounter days={getCountdownStatus(featured.targetDate, todayIso).daysLeft} />
        </section>
      )}

      {upcoming.length > 1 && (
        <section>
          <h2 className={styles.heading}>مواعيدي القادمة</h2>
          <ul className="divide-y divide-line">{upcoming.slice(1).map(countdownRow)}</ul>
        </section>
      )}
      {past.length > 0 && (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-sm font-bold text-muted">
            مواعيد سابقة ({past.length})
            <ChevronDown size={18} className="group-open:rotate-180" />
          </summary>
          <ul className="divide-y divide-line">{past.map(countdownRow)}</ul>
        </details>
      )}

      <section className="space-y-3">
        <h2 className={styles.heading}>إضافة سريعة</h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {PRESETS_2027.map(p => {
            const tracked = isTracked(p);
            return (
              <button
                key={p.title}
                type="button"
                disabled={tracked}
                aria-label={`${tracked ? "تمت إضافة" : "إضافة"} ${p.title}، ${formatDateLocalized(p.targetDate)}`}
                onClick={() => addPreset(p)}
                className={styles.shortcut}
              >
                <span className="absolute end-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-surface-alt text-primary">
                  {tracked ? <Check size={14} /> : <Plus size={14} />}
                </span>
                <Sticker name={p.sticker} className="size-12" />
                <span className="text-[13px] font-bold">{p.label}</span>
                <time dateTime={p.targetDate} className="text-xs text-muted">
                  {formatDateLocalized(p.targetDate, "ar", { month: "long", day: "numeric" })}
                </time>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className={styles.heading}><CalendarDays size={20} className="text-primary" /> عطل ومناسبات 2027</h2>
        <div className="flex gap-1 rounded-2xl bg-surface-alt p-1" role="group" aria-label="تصفية المناسبات">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className="min-h-10 flex-1 rounded-xl text-[13px] font-bold text-muted aria-pressed:bg-surface aria-pressed:text-primary aria-pressed:shadow-sm"
            >
              {label}
            </button>
          ))}
        </div>
        <ul className="divide-y divide-line">
          {holidays.map(h => {
            const st = getCountdownStatus(h.date, todayIso);
            const preset = holidayPreset(h);
            const tracked = isTracked(preset);
            return (
              <li key={h.id} className="flex items-center gap-3 py-3">
                <time
                  dateTime={h.date}
                  className="flex w-14 shrink-0 flex-col items-center rounded-2xl py-2"
                  style={{ backgroundColor: `color-mix(in srgb, ${h.color} 12%, var(--surface))` }}
                >
                  <strong className="text-xl leading-tight">{h.date.slice(-2)}</strong>
                  <span className="text-xs font-semibold">{formatDateLocalized(h.date, "ar", { month: "long" })}</span>
                </time>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold leading-relaxed">{h.titleAr}</h3>
                  <p className={st.status === "past" ? "text-xs text-muted" : "text-xs font-semibold text-primary"}>{st.labelAr}</p>
                </div>
                <button
                  type="button"
                  disabled={tracked}
                  aria-label={`${tracked ? "تمت إضافة" : "تتبّع"} ${h.titleAr}`}
                  onClick={() => addPreset(preset)}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full px-2 text-xs font-bold text-primary enabled:hover:bg-surface-alt disabled:cursor-default disabled:text-success"
                >
                  {tracked ? <Check size={16} /> : <Plus size={16} />}
                  {tracked ? "مُضاف" : "تتبّع"}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="text-xs leading-relaxed text-muted">تواريخ المناسبات الهجرية تقديرية وتخضع للرؤية الرسمية للهلال.</p>
      </section>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="عدّاد تنازلي جديد">
        <form onSubmit={saveCustom} className="space-y-3.5">
          <Field label="اسم الحدث أو الموعد">
            <Input
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: يوم التخرج، سفر، امتحان، عيد ميلاد…"
            />
          </Field>
          <div className="grid gap-3 min-[420px]:grid-cols-2">
            <Field label="التاريخ">
              <Input required type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
            </Field>
            <Field label="التصنيف">
              <Select value={category} onChange={(e) => setCategory(e.target.value as CountdownEvent["category"])}>
                {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>{lbl}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="اللون">
            <div className="flex flex-wrap gap-2">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-8 w-8 rounded-full cursor-pointer ${color === c ? "ring-2 ring-offset-2 ring-ink" : ""}`}
                  style={{ backgroundColor: c }}
                  aria-pressed={color === c}
                  aria-label={c}
                />
              ))}
            </div>
          </Field>
          <Field label="ملاحظة (اختياري)">
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="استعداد أو تذكير صغير…" />
          </Field>
          <label className="flex items-center gap-2 text-xs text-ink">
            <input type="checkbox" checked={pinnedToHome} onChange={(e) => setPinnedToHome(e.target.checked)} />
            <span>إظهاره في الصفحة الرئيسية</span>
          </label>
          <Button type="submit" className="w-full">
            <Sparkles className="h-4 w-4" />
            <span>حفظ العدّاد</span>
          </Button>
        </form>
      </BottomSheet>
    </div>
  );
}
