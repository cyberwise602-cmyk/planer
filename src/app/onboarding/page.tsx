"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { AccessGate } from "@/components/layout/AccessGate";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input, ProgressBar, Textarea } from "@/components/ui/Primitives";
import { BotanicalMark } from "@/components/ui/Illustrations";
import { WheelOfLifeRadar } from "@/components/ui/Charts";
import { LIFE_AREAS, WORD_OF_YEAR_SUGGESTIONS } from "@/lib/constants";
import type { LifeAreaKey } from "@/types/models";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

const TOTAL_STEPS = 12;

export default function OnboardingPage() {
  return (
    <AccessGate>
      <OnboardingContent />
    </AccessGate>
  );
}

function OnboardingContent() {
  const router = useRouter();
  const { profile, updateProfile, upsertItem, notify } = useApp();

  const [step, setStep] = useState(Math.max(1, Math.min(TOTAL_STEPS, profile.onboardingStep || 1)));
  const [name, setName] = useState(profile.fullName || "");
  const [selectedAreas, setSelectedAreas] = useState<LifeAreaKey[]>([
    "faith",
    "health",
    "mental_wellness",
    "work",
    "finance",
    "personal_development",
  ]);
  const [todayReflection, setTodayReflection] = useState({
    feeling: "",
    proudOf: "",
    difficult: "",
    wantToChange: "",
    mattersMost: "",
  });
  const [futureSelf, setFutureSelf] = useState("");
  const [letterTitle, setLetterTitle] = useState("رسالة إلى نفسي في نهاية 2027");
  const [letterBody, setLetterBody] = useState("");
  const [letterUnlockDate, setLetterUnlockDate] = useState("2027-12-31");
  const [word, setWord] = useState(profile.wordOfTheYear || "سكينة");
  const [intentions, setIntentions] = useState("");
  const [leaveBehind, setLeaveBehind] = useState("");
  const [welcome, setWelcome] = useState("");
  const [visionNote, setVisionNote] = useState("");
  const [scores, setScores] = useState<Partial<Record<LifeAreaKey, number>>>({
    faith: 6,
    health: 5,
    mental_wellness: 6,
    work: 6,
    finance: 5,
    personal_development: 6,
  });

  function toggleArea(key: LifeAreaKey) {
    setSelectedAreas((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  async function saveProgress(nextStep: number) {
    await updateProfile({
      fullName: name.trim(),
      wordOfTheYear: word.trim(),
      onboardingStep: nextStep,
    });
  }

  async function finishOnboarding() {
    const now = new Date().toISOString();
    const today = toISODate();
    const year = profile.activeYear || 2027;

    await upsertItem("plannerYears", {
      id: `year-${year}`,
      userId: profile.id,
      year,
      wordOfYear: word.trim(),
      visionStatement: futureSelf.trim(),
      selectedAreas,
      whoAmIToday: todayReflection,
      whoIWantToBecome: futureSelf.trim(),
      intentions: intentions.split("\n").map((s) => s.trim()).filter(Boolean),
      values: [],
      leavingBehind: leaveBehind.split("\n").map((s) => s.trim()).filter(Boolean),
      welcoming: welcome.split("\n").map((s) => s.trim()).filter(Boolean),
      bucketList: [],
      wishes27: [],
      annualBudget: 0,
      budgetCurrency: profile.preferredCurrency,
      readingGoalBooks: 12,
      spiritualGoals: [],
      annualReflection: "",
      createdAt: now,
      updatedAt: now,
    });

    await upsertItem("lifeAssessments", {
      id: `assessment-${year}-baseline`,
      userId: profile.id,
      year,
      periodLabel: "بداية العام",
      assessedOn: today,
      scores,
      notes: "",
      createdAt: now,
      updatedAt: now,
    });

    if (letterBody.trim()) {
      await upsertItem("futureLetters", {
        id: uid(),
        userId: profile.id,
        title: letterTitle.trim() || "رسالة إلى نفسي",
        content: letterBody.trim(),
        letterKind: "end_of_year",
        unlockDate: letterUnlockDate,
        createdAt: now,
        updatedAt: now,
      });
    }

    if (visionNote.trim()) {
      await upsertItem("visionBoards", {
        id: `vision-${year}`,
        userId: profile.id,
        title: `لوحة رؤيتي ${year}`,
        year,
        layoutMode: "grid",
        background: "#F8F7F2",
        items: [
          {
            id: uid(),
            itemType: "quote",
            category: "personal_growth",
            content: visionNote.trim(),
            color: "#E8EFE6",
            x: 20,
            y: 20,
            width: 240,
            height: 140,
            zIndex: 1,
            rotation: 0,
          },
        ],
        createdAt: now,
        updatedAt: now,
      });
    }

    await updateProfile({
      fullName: name.trim(),
      wordOfTheYear: word.trim(),
      onboardingCompleted: true,
      onboardingStep: TOTAL_STEPS,
    });

    notify("تم تجهيز مخططك الشخصي لعام 2027!");
    router.push("/dashboard");
  }

  const wheelItems = selectedAreas.map((k) => {
    const meta = LIFE_AREAS.find((a) => a.key === k)!;
    return { label: meta.ar, value: scores[k] ?? 5, color: meta.color };
  });

  return (
    <main className="app-shell-frame px-4 py-6">
      <div className="w-full space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BotanicalMark className="h-8 w-8" />
            <span className="font-bold text-sm text-ink">بدايتي الجديدة • {step}/{TOTAL_STEPS}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              saveProgress(step);
              router.push("/dashboard");
            }}
            className="text-xs font-medium text-muted hover:text-ink cursor-pointer"
          >
            تخطي والعودة لاحقًا
          </button>
        </div>

        <ProgressBar value={(step / TOTAL_STEPS) * 100} label="تقدم الإعداد" />

        <Card className="p-5 sm:p-7 space-y-5">
          {step === 1 && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 text-primary">
                <Sparkles className="h-7 w-7" />
              </div>
              <h1 className="text-2xl font-bold text-ink">مرحبًا بك في رحلتك نحو عام أفضل.</h1>
              <p className="text-sm text-muted">
                خطوات اختيارية وهادئة تساعدك على بناء مخطط 2027 بما يناسبك. يمكنك تخطي أي خطوة والعودة إليها لاحقًا.
              </p>
              <Field label="ما الاسم الذي تحب أن نناديك به؟" className="text-start">
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="اكتب اسمك..." />
              </Field>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-ink">مجالات الحياة التي تركز عليها</h2>
              <p className="text-sm text-muted">اختر المجالات التي تهمك هذا العام.</p>
              <div className="grid grid-cols-2 gap-2.5">
                {LIFE_AREAS.map((area) => {
                  const active = selectedAreas.includes(area.key);
                  return (
                    <button
                      key={area.key}
                      type="button"
                      onClick={() => toggleArea(area.key)}
                      className={`min-h-[52px] rounded-2xl border p-2.5 text-xs font-medium transition-colors flex items-center justify-between gap-2 text-start cursor-pointer ${
                        active ? "border-primary bg-primary/10 text-ink" : "border-line bg-bg text-muted"
                      }`}
                    >
                      <span className="leading-snug">{area.ar}</span>
                      {active ? <Check className="h-4 w-4 shrink-0 text-primary" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3.5">
              <h2 className="text-xl font-bold text-ink">من أنا اليوم؟</h2>
              <Field label="كيف أشعر تجاه حياتي اليوم؟">
                <Textarea value={todayReflection.feeling} onChange={(e) => setTodayReflection({ ...todayReflection, feeling: e.target.value })} className="min-h-[68px]" />
              </Field>
              <Field label="بماذا أفخر حاليًا؟">
                <Textarea value={todayReflection.proudOf} onChange={(e) => setTodayReflection({ ...todayReflection, proudOf: e.target.value })} className="min-h-[68px]" />
              </Field>
              <Field label="ما الذي يبدو صعبًا الآن؟">
                <Textarea value={todayReflection.difficult} onChange={(e) => setTodayReflection({ ...todayReflection, difficult: e.target.value })} className="min-h-[68px]" />
              </Field>
              <Field label="ما الذي أرغب في تغييره، وما الأهم بالنسبة لي؟">
                <Textarea value={todayReflection.mattersMost} onChange={(e) => setTodayReflection({ ...todayReflection, mattersMost: e.target.value })} className="min-h-[68px]" />
              </Field>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3.5">
              <h2 className="text-xl font-bold text-ink">من أريد أن أصبح؟</h2>
              <p className="text-sm text-muted">صف نسختك المستقبلية بلطف وواقعية في نهاية 2027.</p>
              <Textarea value={futureSelf} onChange={(e) => setFutureSelf(e.target.value)} placeholder="في نهاية 2027، أرى نفسي أكثر هدوءًا وتنظيمًا..." className="min-h-[160px]" />
            </div>
          )}

          {step === 5 && (
            <div className="space-y-3.5">
              <h2 className="text-xl font-bold text-ink">رسالة إلى نفسي المستقبلية</h2>
              <p className="text-xs text-muted">تُحفظ محليًا بخصوصية ويمكنك فتحها أو تعديل موعدها متى شئت.</p>
              <Field label="العنوان">
                <Input value={letterTitle} onChange={(e) => setLetterTitle(e.target.value)} />
              </Field>
              <Field label="تاريخ الفتح المقترح">
                <Input type="date" value={letterUnlockDate} onChange={(e) => setLetterUnlockDate(e.target.value)} />
              </Field>
              <Field label="نص الرسالة">
                <Textarea value={letterBody} onChange={(e) => setLetterBody(e.target.value)} placeholder="إلى نفسي في ديسمبر 2027..." className="min-h-[140px]" />
              </Field>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-ink">كلمة العام</h2>
              <p className="text-sm text-muted">اختر كلمة تلهم اختياراتك طوال 2027 أو اكتب كلمتك الخاصة.</p>
              <div className="flex flex-wrap gap-2">
                {WORD_OF_YEAR_SUGGESTIONS.map((w) => (
                  <button
                    key={w.key}
                    type="button"
                    onClick={() => setWord(w.ar)}
                    className={`min-h-[40px] rounded-full px-4 text-sm font-medium border cursor-pointer ${
                      word === w.ar ? "border-primary bg-primary text-primary-text" : "border-line bg-bg text-ink"
                    }`}
                  >
                    {w.ar}
                  </button>
                ))}
              </div>
              <Field label="أو اكتب كلمة خاصة بك">
                <Input value={word} onChange={(e) => setWord(e.target.value)} />
              </Field>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-3.5">
              <h2 className="text-xl font-bold text-ink">نواياي وقيمي لهذا العام</h2>
              <p className="text-sm text-muted">اكتب كل نية أو قيمة في سطر منفصل.</p>
              <Textarea value={intentions} onChange={(e) => setIntentions(e.target.value)} placeholder={"الاستمرارية على القليل الدائم\nالرفق بنفسي في الأيام الصعبة\nالوضوح في إدارة المال"} className="min-h-[150px]" />
            </div>
          )}

          {step === 8 && (
            <div className="space-y-3.5">
              <h2 className="text-xl font-bold text-ink">ما أتركه خلفي</h2>
              <p className="text-sm text-muted">عادات أو أنماط ترغب في التخفف منها بهدوء (سطر لكل بند).</p>
              <Textarea value={leaveBehind} onChange={(e) => setLeaveBehind(e.target.value)} placeholder={"السهر دون حاجة\nتأجيل القرارات الصغيرة"} className="min-h-[150px]" />
            </div>
          )}

          {step === 9 && (
            <div className="space-y-3.5">
              <h2 className="text-xl font-bold text-ink">ما أرحب به في 2027</h2>
              <p className="text-sm text-muted">تجارب وعادات جديدة تستقبلها برحابة صدر.</p>
              <Textarea value={welcome} onChange={(e) => setWelcome(e.target.value)} placeholder={"صباحات هادئة دون تسرع\nمشي أسبوعي في الطبيعة\nتعلم مهارة أحبها"} className="min-h-[150px]" />
            </div>
          )}

          {step === 10 && (
            <div className="space-y-3.5">
              <h2 className="text-xl font-bold text-ink">بداية لوحة الرؤية</h2>
              <p className="text-sm text-muted">اكتب عبارة أو أمنية تفتتح بها لوحة رؤيتك، ويمكنك إضافة الصور والملصقات لاحقًا.</p>
              <Textarea value={visionNote} onChange={(e) => setVisionNote(e.target.value)} placeholder="عام من الهدوء والإنجاز المتوازن..." className="min-h-[120px]" />
            </div>
          )}

          {step === 11 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-ink">عجلة الحياة</h2>
              <p className="text-sm text-muted">قيّم رضاك الحالي في كل مجال من 1 إلى 10 للمقارنة خلال العام.</p>
              <WheelOfLifeRadar items={wheelItems} size={260} />
              <div className="space-y-3 max-h-[300px] overflow-y-auto pe-1">
                {selectedAreas.map((k) => {
                  const meta = LIFE_AREAS.find((a) => a.key === k)!;
                  const val = scores[k] ?? 5;
                  return (
                    <div key={k} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span>{meta.ar}</span>
                        <span className="text-primary font-bold">{val}/10</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={10}
                        value={val}
                        onChange={(e) => setScores({ ...scores, [k]: Number(e.target.value) })}
                        className="w-full accent-primary cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === 12 && (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-text">
                <Check className="h-7 w-7" />
              </div>
              <h2 className="text-2xl font-bold text-ink">مخططك الشخصي جاهز!</h2>
              <p className="text-sm text-muted">
                {name ? `أهلاً ${name}. ` : ""}كلمة عامك هي <strong className="text-primary">{word || "سكينة"}</strong>، واخترت {selectedAreas.length} مجالات للتركيز.
              </p>
              <Button onClick={finishOnboarding} className="w-full" size="lg">
                الدخول إلى لوحتي الشخصية
              </Button>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-line">
            <Button
              type="button"
              variant="outline"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowRight className="h-4 w-4 ltr:rotate-180" />
              <span>السابق</span>
            </Button>
            {step < TOTAL_STEPS ? (
              <Button
                type="button"
                onClick={async () => {
                  const next = step + 1;
                  await saveProgress(next);
                  setStep(next);
                }}
              >
                <span>التالي</span>
                <ArrowLeft className="h-4 w-4 ltr:rotate-180" />
              </Button>
            ) : null}
          </div>
        </Card>
      </div>
    </main>
  );
}
