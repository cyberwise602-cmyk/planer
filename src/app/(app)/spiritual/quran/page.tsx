"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Card, Field, Input, PageHeader, ProgressBar, Select, Tabs, Textarea } from "@/components/ui/Primitives";
import { SURAHS, TOTAL_QURAN_PAGES, estimateKhatmahCompletionDate } from "@/lib/domain/quran";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import type { QuranPlan } from "@/types/models";

export default function QuranPlannerPage() {
  const { profile, data, upsertItem, notify } = useApp();
  const todayIso = toISODate();
  const [tab, setTab] = useState("juz");
  const [newPlanTitle, setNewPlanTitle] = useState("");
  const [dailyTarget, setDailyTarget] = useState("4");
  const [refForm, setRefForm] = useState({ verseRef: "", verseText: "", reflection: "", lesson: "", actionStep: "" });

  const activePlan: QuranPlan = data.quranPlans.find((p) => p.isActive) ?? {
    id: "quran-main-plan",
    userId: profile.id,
    title: "ختمتي لعام 2027",
    planType: "khatmah",
    startDate: todayIso,
    dailyPagesTarget: 4,
    completedJuz: [],
    pagesReadTotal: 0,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  async function toggleJuz(juz: number) {
    const exists = activePlan.completedJuz.includes(juz);
    const completedJuz = exists
      ? activePlan.completedJuz.filter((j) => j !== juz)
      : [...activePlan.completedJuz, juz].sort((a, b) => a - b);
    await upsertItem("quranPlans", { ...activePlan, completedJuz, updatedAt: new Date().toISOString() });
  }

  async function createPlan(e: React.FormEvent) {
    e.preventDefault();
    if (!newPlanTitle.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("quranPlans", {
      id: uid(),
      userId: profile.id,
      title: newPlanTitle.trim(),
      planType: "khatmah",
      startDate: todayIso,
      dailyPagesTarget: Math.max(1, Number(dailyTarget) || 4),
      completedJuz: [],
      pagesReadTotal: 0,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    setNewPlanTitle("");
    notify("تم إنشاء خطة ختمة جديدة.");
  }

  async function addReflection(e: React.FormEvent) {
    e.preventDefault();
    if (!refForm.reflection.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("quranReflections", {
      id: uid(),
      userId: profile.id,
      planId: activePlan.id,
      entryDate: todayIso,
      pagesRead: 0,
      verseText: refForm.verseText.trim(),
      verseRef: refForm.verseRef.trim(),
      reflection: refForm.reflection.trim(),
      lesson: refForm.lesson.trim(),
      actionStep: refForm.actionStep.trim(),
      createdAt: now,
      updatedAt: now,
    });
    setRefForm({ verseRef: "", verseText: "", reflection: "", lesson: "", actionStep: "" });
    notify("تم حفظ التدبر في دفترك الخاص.");
  }

  const estimate = estimateKhatmahCompletionDate(
    activePlan.completedJuz.length,
    activePlan.pagesReadTotal,
    activePlan.dailyPagesTarget,
    todayIso
  );

  return (
    <div className="space-y-4">
      <PageHeader title="مخطط القرآن الكريم" subtitle="تابعي وردك وخطّة الختمة واكتبي خواطرك." backHref="/spiritual" />

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-ink">{activePlan.title}</h2>
            <p className="text-xs text-muted">
              الورد اليومي: {activePlan.dailyPagesTarget} صفحات • المتبقي نحو {estimate.remainingPages} صفحة (إنهاء تقديري: {estimate.estimatedDate})
            </p>
          </div>
          <Badge tone="primary">{activePlan.completedJuz.length} / 30 جزء</Badge>
        </div>
        <ProgressBar value={100*(1-estimate.remainingPages/TOTAL_QURAN_PAGES)} />
        {estimate.remainingPages>0&&<Button variant="secondary" onClick={()=>upsertItem("quranPlans",{...activePlan,pagesReadTotal:Math.min(TOTAL_QURAN_PAGES,TOTAL_QURAN_PAGES-estimate.remainingPages+activePlan.dailyPagesTarget)})}>
          قرأتُ الورد · من ص {TOTAL_QURAN_PAGES-estimate.remainingPages+1} إلى {Math.min(TOTAL_QURAN_PAGES,TOTAL_QURAN_PAGES-estimate.remainingPages+activePlan.dailyPagesTarget)}
        </Button>}
        <div className="grid grid-cols-2 gap-2">
          <Field label="الورد اليومي (صفحات)">
            <Input
              type="number"
              min="1"
              max="604"
              value={activePlan.dailyPagesTarget}
              onChange={(e) =>
                upsertItem("quranPlans", {
                  ...activePlan,
                  dailyPagesTarget: Math.max(1, Number(e.target.value) || 1),
                })
              }
            />
          </Field>
          <Field label={`إجمالي الصفحات المقروءة (${TOTAL_QURAN_PAGES})`}>
            <Input
              type="number"
              min="0"
              max={TOTAL_QURAN_PAGES}
              value={activePlan.pagesReadTotal}
              onChange={(e) =>
                upsertItem("quranPlans", {
                  ...activePlan,
                  pagesReadTotal: Math.min(TOTAL_QURAN_PAGES, Math.max(0, Number(e.target.value) || 0)),
                })
              }
            />
          </Field>
        </div>
      </Card>

      <Tabs
        items={[
          { key: "juz", label: "الأجزاء (30)" },
          { key: "surahs", label: "السور والحفظ (114)" },
          { key: "reflect", label: "دفتر التدبر" },
          { key: "plans", label: "خطط متعددة" },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === "juz" && (
        <Card className="p-4">
          <p className="text-xs text-muted mb-3">اضغط على أي جزء لتلوينه كمكتمل.</p>
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
              const done = activePlan.completedJuz.includes(juz);
              return (
                <button
                  key={juz}
                  type="button"
                  onClick={() => toggleJuz(juz)}
                  className={`min-h-[46px] rounded-2xl border text-sm font-bold transition-colors cursor-pointer ${
                    done ? "border-primary bg-primary text-primary-text" : "border-line bg-bg text-ink hover:border-primary"
                  }`}
                >
                  {juz}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {tab === "surahs" && (
        <Card className="space-y-2 max-h-[55vh] overflow-y-auto">
          {SURAHS.map((s) => {
            const mem = data.memorizationEntries.find((m) => m.surahNumber === s.number);
            return (
              <div key={s.number} className="flex items-center justify-between gap-2 rounded-xl bg-bg px-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    {s.number}. سورة {s.nameAr}
                  </p>
                  <p className="text-[11px] text-muted">{s.ayahs} آية • الجزء {s.juzStart}</p>
                </div>
                <Select
                  value={mem?.status || "planned"}
                  onChange={async (e) => {
                    const now = new Date().toISOString();
                    await upsertItem("memorizationEntries", {
                      id: mem?.id || `mem-${s.number}`,
                      userId: profile.id,
                      surahNumber: s.number,
                      status: e.target.value as "planned" | "in_progress" | "memorized" | "revising",
                      notes: mem?.notes || "",
                      createdAt: mem?.createdAt || now,
                      updatedAt: now,
                    });
                  }}
                  className="w-auto min-h-[36px] text-xs"
                >
                  <option value="planned">قائمة القراءة</option>
                  <option value="in_progress">جاري الحفظ</option>
                  <option value="memorized">محفوظة</option>
                  <option value="revising">قيد المراجعة</option>
                </Select>
              </div>
            );
          })}
        </Card>
      )}

      {tab === "reflect" && (
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="text-sm font-bold text-ink">إضافة تدبر جديد</h2>
            <p className="text-[11px] text-muted">
              لا يولّد التطبيق آيات تلقائيًا — أدخل الآية الموثقة من مصحفك مع مرجع السورة ورقم الآية.
            </p>
            <form onSubmit={addReflection} className="space-y-3">
              <Field label="السورة ورقم الآية"><Input value={refForm.verseRef} onChange={(e) => setRefForm({ ...refForm, verseRef: e.target.value })} placeholder="مثال: الشرح: 5–6" /></Field>
              <Field label="الآية (من مصدر موثق)"><Textarea value={refForm.verseText} onChange={(e) => setRefForm({ ...refForm, verseText: e.target.value })} className="min-h-[68px]" /></Field>
              <Field label="تأملي الشخصي"><Textarea required value={refForm.reflection} onChange={(e) => setRefForm({ ...refForm, reflection: e.target.value })} /></Field>
              <Field label="الدرس المستفاد"><Input value={refForm.lesson} onChange={(e) => setRefForm({ ...refForm, lesson: e.target.value })} /></Field>
              <Field label="خطوة عملية"><Input value={refForm.actionStep} onChange={(e) => setRefForm({ ...refForm, actionStep: e.target.value })} /></Field>
              <Button type="submit">حفظ التدبر</Button>
            </form>
          </Card>

          {data.quranReflections.map((r) => (
            <Card key={r.id} className="space-y-2">
              <div className="flex justify-between text-xs text-muted">
                <span>{r.verseRef || "تدبر"}</span>
                <span>{r.entryDate}</span>
              </div>
              {r.verseText ? <p className="text-sm font-semibold text-primary leading-relaxed">{r.verseText}</p> : null}
              <p className="text-sm text-ink">{r.reflection}</p>
              {r.actionStep ? <p className="text-xs text-muted">العمل: {r.actionStep}</p> : null}
            </Card>
          ))}
        </div>
      )}

      {tab === "plans" && (
        <Card className="space-y-3">
          <form onSubmit={createPlan} className="grid gap-2">
            <Input value={newPlanTitle} onChange={(e) => setNewPlanTitle(e.target.value)} placeholder="اسم الختمة (مثل: ختمة رمضان)" className="sm:col-span-1" />
            <Input type="number" min="1" value={dailyTarget} onChange={(e) => setDailyTarget(e.target.value)} placeholder="صفحات/يوم" />
            <Button type="submit"><Plus className="h-4 w-4" />إنشاء خطة</Button>
          </form>
          <div className="space-y-2">
            {data.quranPlans.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl bg-bg p-3 text-sm">
                <div>
                  <p className="font-semibold">{p.title}</p>
                  <p className="text-xs text-muted">{p.completedJuz.length}/30 جزء • {p.dailyPagesTarget} صفحات/يوم</p>
                </div>
                <Badge>{p.isActive ? "نشطة" : "محفوظة"}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
