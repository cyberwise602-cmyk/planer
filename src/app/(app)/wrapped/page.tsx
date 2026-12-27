"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Printer } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, PageHeader } from "@/components/ui/Primitives";
import { buildWrappedSummary } from "@/lib/domain/wrapped";
import { formatMoney } from "@/lib/domain/finance";
import { Sticker } from "@/components/ui/DiaryArt";
import { MOOD_OPTIONS } from "@/lib/constants";

export default function WrappedPage() {
  const { profile, data } = useApp();
  const [slide, setSlide] = useState(0);
  const [includeFinance, setIncludeFinance] = useState(false);
  const [includeMoods, setIncludeMoods] = useState(true);

  const summary = buildWrappedSummary(profile.activeYear || 2027, data);

  const slides = [
    {
      title: `ملخص عام ${summary.year}`,
      big: `${summary.tasksCompleted}`,
      caption: "مهمة مكتملة مسجلة في رحلتك حتى الآن.",
    },
    {
      title: "الأهداف",
      big: `${summary.goalsAchieved} / ${summary.goalsTotal}`,
      caption: "هدف مكتمل من إجمالي أهداف العام.",
    },
    {
      title: "التركيز والمعرفة",
      big: `${summary.focusHours} س`,
      caption: `ساعات تركيز • ${summary.booksCompleted} كتب مكتملة • ${summary.coursesCompleted} دورات.`,
    },
    {
      title: "الذكريات والإنجازات",
      big: `${summary.achievementsCount}`,
      caption: `ورقة في جرة الإنجازات و${summary.memoriesCount} ذكرى محفوظة.`,
    },
    ...(includeFinance
      ? [
          {
            title: "الادخار المسجل",
            big:
              summary.savingsByCurrency.length > 0
                ? summary.savingsByCurrency.map((s) => formatMoney(s.total, s.currency)).join(" | ")
                : "0",
            caption: "مع فصل كامل بين العملات.",
          },
        ]
      : []),
    ...(includeMoods
      ? [
          {
            title: "حديقة المزاج",
            big: `${summary.moodCount}`,
            caption: "يومًا سجّلتِ فيه مزاجك هذا العام.",
          },
        ]
      : []),
  ];

  const current = slides[Math.min(slide, slides.length - 1)];

  return (
    <div className="space-y-4">
      <PageHeader
        title={`ملخص عامي ${summary.year}`}
        subtitle="بيانات حقيقية فقط. المعلومات الحساسة مستثناة افتراضيًا من المشاركة."
        action={
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />طباعة / PDF
          </Button>
        }
      />

      <Card className="flex flex-wrap gap-4 text-xs">
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={includeFinance} onChange={(e) => setIncludeFinance(e.target.checked)} />
          تضمين أرقام الادخار (مخفية افتراضيًا)
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={includeMoods} onChange={(e) => setIncludeMoods(e.target.checked)} />
          تضمين ملخّص حديقة المزاج
        </label>
      </Card>

      <Card className="min-h-[340px] flex flex-col items-center justify-between text-center p-8 bg-surface-alt/70">
        <p className="text-xs font-semibold text-primary uppercase tracking-wider">{current.title}</p>
        <div className="space-y-3 my-4">
          <p className="text-4xl sm:text-6xl font-bold text-ink">{current.big}</p>
          <p className="text-sm sm:text-base text-muted max-w-md mx-auto">{current.caption}</p>
          {current.title === "حديقة المزاج" && summary.topMoods.length > 0 ? (
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {summary.topMoods.map((m) => (
                <div key={m.moodKey} className="flex flex-col items-center gap-1 text-[11px]">
                  <Sticker name={MOOD_OPTIONS.find((mood) => mood.key === m.moodKey)?.key ?? "neutral"} className="size-11" />
                  <span>{m.label} ({m.count})</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div className="flex items-center gap-3 no-print">
          <Button size="sm" variant="outline" disabled={slide === 0} onClick={() => setSlide((s) => Math.max(0, s - 1))}>
            <ChevronRight className="h-4 w-4 ltr:rotate-180" />السابق
          </Button>
          <span className="text-xs text-muted">{slide + 1} / {slides.length}</span>
          <Button size="sm" disabled={slide >= slides.length - 1} onClick={() => setSlide((s) => Math.min(slides.length - 1, s + 1))}>
            التالي<ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          </Button>
        </div>
      </Card>
    </div>
  );
}
