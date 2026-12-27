"use client";

import React, { useState } from "react";
import {
  ArrowLeft, ArrowRight, CalendarDays, Check, CheckCircle2, Clock,
  Coins, Footprints, Gift, Hash, Heart, ListChecks, Percent, Sparkles,
} from "lucide-react";
import { BottomSheet, Button } from "@/components/ui/Primitives";
import { AREA_STICKERS, Sticker } from "@/components/ui/DiaryArt";
import { LIFE_AREAS } from "@/lib/constants";
import { addDays, formatDateLocalized, toISODate } from "@/lib/domain/dates";
import type { CurrencyCode, Goal, GoalMeasurementType } from "@/types/models";
import styles from "./GoalComposerSheet.module.css";

export interface GoalDraftPayload {
  title: string;
  description: string;
  category: string;
  quarter?: 1 | 2 | 3 | 4;
  measurementType: GoalMeasurementType;
  targetValue: number;
  currentValue: number;
  unit?: string;
  currency?: CurrencyCode;
  deadline: string;
  whyItMatters: string;
  firstStep: string;
  personalReward: string;
  coverColor: string;
}

interface GoalComposerSheetProps {
  open: boolean;
  onClose: () => void;
  activeYear: number;
  defaultCurrency: CurrencyCode;
  inspiration?: GoalInspiration;
  initialCategory?: string;
  onCreate: (payload: GoalDraftPayload) => Promise<void>;
}

export interface GoalInspiration {
  label: string;
  title: string;
  category: string;
  measurementType: GoalMeasurementType;
  targetValue: number;
  unit?: string;
  firstStep: string;
}

export const INSPIRATIONS: GoalInspiration[] = [
  {
    label: "قراءة 12 كتابًا",
    title: "قراءة 12 كتابًا نافعًا",
    category: "education",
    measurementType: "number",
    targetValue: 12,
    unit: "كتاب",
    firstStep: "اختيار أول كتاب ووضعه بجانب السرير",
  },
  {
    label: "صندوق للطوارئ",
    title: "ادخار مبلغ للطوارئ",
    category: "finance",
    measurementType: "currency",
    targetValue: 120000,
    firstStep: "تخصيص أول ظرف ادخار هذا الشهر",
  },
  {
    label: "ختم القرآن وتدبره",
    title: "ختم القرآن الكريم بتدبر",
    category: "faith",
    measurementType: "number",
    targetValue: 30,
    unit: "جزء",
    firstStep: "قراءة صفحتين بعد صلاة الفجر غدًا",
  },
  {
    label: "المشي 100 مرة",
    title: "الاستمرار على المشي والنشاط",
    category: "health",
    measurementType: "number",
    targetValue: 100,
    unit: "جلسة",
    firstStep: "مشي 15 دقيقة في الهواء الطلق اليوم",
  },
  {
    label: "تعلّم مهارة جديدة",
    title: "إتقان مهارة مهنية جديدة",
    category: "work",
    measurementType: "milestones",
    targetValue: 100,
    firstStep: "تحديد دورة واحدة موثوقة والبدء بأول درس",
  },
];

const STEPS = ["الهدف", "القياس", "التفاصيل"] as const;

const MEASUREMENTS = [
  { key: "milestones", label: "خطوات", hint: "محطات متتالية", icon: ListChecks },
  { key: "number", label: "عدد محدد", hint: "كتب أو جلسات", icon: Hash },
  { key: "currency", label: "مبلغ مالي", hint: "ادخار أو دخل", icon: Coins },
  { key: "percentage", label: "نسبة مئوية", hint: "من 0 إلى 100٪", icon: Percent },
  { key: "duration", label: "مدّة زمنية", hint: "ساعات أو دقائق", icon: Clock },
  { key: "binary", label: "إنجاز واحد", hint: "مرة واحدة", icon: CheckCircle2 },
] as const;

const AREA_LABELS: Record<string, string> = {
  faith: "الروحانيات",
  health: "صحة الجسد",
  mental_wellness: "صحة النفس",
  finance: "المال",
  personal_development: "تطوير الذات",
};

function measurementDefaults(idea?: GoalInspiration) {
  return {
    number: { value: idea?.measurementType === "number" ? String(idea.targetValue) : "12", unit: idea?.unit ?? "" },
    duration: { value: "30", unit: "ساعة" },
    currency: { value: idea?.measurementType === "currency" ? String(idea.targetValue) : "50000", unit: "" },
  };
}

export function GoalComposerSheet({ open, ...props }: GoalComposerSheetProps) {
  return (
    <BottomSheet
      open={open}
      onClose={props.onClose}
      title="صياغة هدف جديد"
      className={styles.sheet}
      contentClassName={styles.content}
    >
      <GoalForm {...props} />
    </BottomSheet>
  );
}

function GoalForm({
  onClose,
  activeYear,
  defaultCurrency,
  inspiration,
  initialCategory = "personal_development",
  onCreate,
}: Omit<GoalComposerSheetProps, "open">) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [title, setTitle] = useState(inspiration?.title ?? "");
  const [category, setCategory] = useState(inspiration?.category ?? initialCategory);
  const [measurementType, setMeasurementType] = useState<GoalMeasurementType>(inspiration?.measurementType ?? "milestones");
  const [targets, setTargets] = useState(() => measurementDefaults(inspiration));
  const [deadline, setDeadline] = useState(`${activeYear}-12-31`);
  const [quarter, setQuarter] = useState<Goal["quarter"]>();
  const [whyItMatters, setWhyItMatters] = useState("");
  const [firstStep, setFirstStep] = useState(inspiration?.firstStep ?? "");
  const [personalReward, setPersonalReward] = useState("");

  const area = LIFE_AREAS.find((a) => a.key === category) || LIFE_AREAS[0];
  const currencyLabel = defaultCurrency === "DZD" ? "دج" : defaultCurrency;
  const target = measurementType === "number" || measurementType === "currency" || measurementType === "duration"
    ? targets[measurementType] : null;
  const validTitle = !!title.trim();
  const validTarget = !target || (Number.isFinite(Number(target.value)) && Number(target.value) >= 1);
  const canSave = validTitle && validTarget && !saving;
  const measurementLabel = target
    ? `${Number(target.value).toLocaleString("en-US")} ${measurementType === "currency" ? currencyLabel : target.unit}`
    : MEASUREMENTS.find((m) => m.key === measurementType)?.label;

  const horizons = [
    { label: "بعد 30 يومًا", date: addDays(toISODate(), 30), quarter: undefined },
    { label: "نهاية الربع الأول", date: `${activeYear}-03-31`, quarter: 1 },
    { label: "منتصف العام", date: `${activeYear}-06-30`, quarter: 2 },
    { label: `نهاية ${activeYear}`, date: `${activeYear}-12-31`, quarter: 4 },
  ] as const;

  function applyInspiration(item: GoalInspiration) {
    setTitle(item.title);
    setCategory(item.category);
    setMeasurementType(item.measurementType);
    setTargets(measurementDefaults(item));
    setFirstStep(item.firstStep);
  }

  async function submitGoal() {
    if (!canSave) return;
    setSaving(true);
    setError("");
    try {
      await onCreate({
        title: title.trim(),
        description: "",
        category,
        quarter,
        measurementType,
        targetValue: target ? Number(target.value) : measurementType === "binary" ? 1 : 100,
        currentValue: 0,
        unit: target?.unit.trim() || undefined,
        currency: measurementType === "currency" ? defaultCurrency : undefined,
        deadline,
        whyItMatters: whyItMatters.trim(),
        firstStep: firstStep.trim(),
        personalReward: personalReward.trim(),
        coverColor: area.color,
      });
      onClose();
    } catch {
      setError("تعذّر حفظ الهدف. حاولي مرة أخرى.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className={styles.steps} role="group" aria-label="خطوات صياغة الهدف">
        {STEPS.map((label, index) => (
          <button
            key={label}
            type="button"
            aria-current={step === index ? "step" : undefined}
            data-done={index < step}
            disabled={saving || (index > 0 && !validTitle) || (index === 2 && !validTarget)}
            onClick={() => setStep(index)}
          >
            <span>{index < step ? <Check size={14} aria-hidden /> : index + 1}</span>
            {label}
          </button>
        ))}
      </div>

      <div key={step} className={styles.body} role="group" aria-label={STEPS[step]}>
        {step === 0 && (
          <>
            <label className={styles.title}>
              <span>ما الهدف الذي تحلمين به؟</span>
              <textarea
                rows={2}
                aria-label="عنوان الهدف"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلًا، قراءة 12 كتابًا هذا العام"
              />
              <Sticker name="target" />
            </label>

            <section>
              <h3><Sparkles size={16} aria-hidden /> أفكار سريعة</h3>
              <div className={styles.ideas}>
                {INSPIRATIONS.map((idea) => (
                  <button key={idea.category} type="button" onClick={() => applyInspiration(idea)}>
                    <Sticker name={AREA_STICKERS[idea.category]} />
                    {idea.label}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <h3>مجال الهدف</h3>
              <div className={styles.areas}>
                {LIFE_AREAS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    aria-label={item.ar}
                    aria-pressed={category === item.key}
                    onClick={() => setCategory(item.key)}
                  >
                    <Sticker name={AREA_STICKERS[item.key]} />
                    {AREA_LABELS[item.key] || item.ar}
                    {category === item.key && <Check size={16} aria-hidden />}
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {step === 1 && (
          <>
            <section>
              <h3>كيف تتابعين تقدّمك؟</h3>
              <div className={styles.measures}>
                {MEASUREMENTS.map(({ key, label, hint, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={measurementType === key}
                    onClick={() => setMeasurementType(key)}
                  >
                    <Icon size={19} aria-hidden />
                    <span>{label}<small>{hint}</small></span>
                  </button>
                ))}
              </div>
            </section>

            {target && (
              <div className={styles.targets}>
                <label>
                  {measurementType === "currency" ? `المبلغ (${currencyLabel})`
                    : measurementType === "duration" ? "المدّة المستهدفة" : "العدد المستهدف"}
                  <input
                    type="number"
                    min="1"
                    step="any"
                    inputMode="decimal"
                    value={target.value}
                    aria-invalid={!validTarget}
                    onChange={(e) => setTargets({ ...targets, [measurementType]: { ...target, value: e.target.value } })}
                  />
                </label>
                {measurementType !== "currency" && (
                  <label>
                    الوحدة
                    <input
                      value={target.unit}
                      onChange={(e) => setTargets({ ...targets, [measurementType]: { ...target, unit: e.target.value } })}
                      placeholder={measurementType === "duration" ? "ساعة" : "كتاب، مرة…"}
                    />
                  </label>
                )}
                {!validTarget && <p role="alert">أدخلي قيمة تساوي 1 أو أكثر.</p>}
              </div>
            )}

            <section>
              <h3><CalendarDays size={17} aria-hidden /> الموعد المستهدف</h3>
              <div className={styles.dates}>
                {horizons.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    aria-pressed={deadline === item.date}
                    onClick={() => { setDeadline(item.date); setQuarter(item.quarter); }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <label className={styles.calendar}>
                تاريخ محدّد
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => { setDeadline(e.target.value); setQuarter(undefined); }}
                />
              </label>
            </section>
          </>
        )}

        {step === 2 && (
          <>
            <section className={styles.preview}>
              <Sticker name={AREA_STICKERS[category]} />
              <div>
                <span>{area.ar}</span>
                <h3>{title.trim()}</h3>
                <p>
                  <span>{measurementLabel}</span>
                  {deadline && (
                    <time dateTime={deadline}>
                      <CalendarDays size={14} aria-hidden />
                      {formatDateLocalized(deadline, "ar", { day: "numeric", month: "long", year: "numeric" })}
                    </time>
                  )}
                </p>
              </div>
            </section>
            <section className={styles.notes}>
              <h3>لمسات شخصية <small>اختيارية</small></h3>
              <label>
                <span><Heart size={17} aria-hidden /> لماذا يهمّك هذا الهدف؟</span>
                <textarea rows={2} value={whyItMatters} onChange={(e) => setWhyItMatters(e.target.value)}
                  placeholder="ما الذي سيتغيّر عند تحقيقه؟" />
              </label>
              <label>
                <span><Footprints size={17} aria-hidden /> أول خطوة</span>
                <textarea rows={2} value={firstStep} onChange={(e) => setFirstStep(e.target.value)}
                  placeholder="شيء بسيط تبدئين به اليوم" />
              </label>
              <label>
                <span><Gift size={17} aria-hidden /> مكافأتك عند الإنجاز</span>
                <input value={personalReward} onChange={(e) => setPersonalReward(e.target.value)}
                  placeholder="كتاب جديد أو نزهة" />
              </label>
            </section>
          </>
        )}
      </div>

      <div className={styles.actions}>
        {error && <p role="alert">{error}</p>}
        {step === 0 && validTitle && target && validTarget && (
          <p>{area.ar} · {measurementLabel}</p>
        )}
        {step === 0 ? (
          <Button variant="ghost" disabled={!canSave} onClick={submitGoal}>حفظ سريع</Button>
        ) : (
          <Button variant="ghost" disabled={saving} onClick={() => setStep(step - 1)}>
            <ArrowRight size={17} className="ltr:rotate-180" aria-hidden /> رجوع
          </Button>
        )}
        {step < 2 ? (
          <Button disabled={!validTitle || saving || (step === 1 && !validTarget)} onClick={() => setStep(step + 1)}>
            التالي <ArrowLeft size={18} className="ltr:rotate-180" aria-hidden />
          </Button>
        ) : (
          <Button disabled={!canSave} onClick={submitGoal}>
            <Check size={18} aria-hidden /> {saving ? "جارٍ الحفظ…" : "إضافة الهدف"}
          </Button>
        )}
      </div>
    </>
  );
}
