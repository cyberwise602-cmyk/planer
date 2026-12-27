"use client";

import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Card, EmptyState, Field, PageHeader, Tabs, Textarea } from "@/components/ui/Primitives";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import type { Review } from "@/types/models";

const REVIEW_PROMPTS: Record<Review["reviewType"], { label: string; questions: { key: string; q: string }[] }> = {
  daily: {
    label: "يومية",
    questions: [
      { key: "accomplished", q: "ما الذي أنجزته اليوم؟" },
      { key: "feeling", q: "كيف شعرت اليوم؟" },
      { key: "went_well", q: "ما الذي سار بشكل جيد؟" },
      { key: "difficult", q: "ما الذي كان صعبًا؟" },
      { key: "improve", q: "ما الذي يمكنني تحسينه غدًا؟" },
    ],
  },
  weekly: {
    label: "أسبوعية",
    questions: [
      { key: "achievements", q: "أهم إنجازات الأسبوع" },
      { key: "best_moment", q: "أجمل لحظة في هذا الأسبوع" },
      { key: "challenges", q: "التحديات والعقبات" },
      { key: "lessons", q: "الدروس المستفادة" },
      { key: "next_priorities", q: "أولويات الأسبوع القادم" },
    ],
  },
  monthly: {
    label: "شهرية",
    questions: [
      { key: "worked", q: "ما الذي نجح؟" },
      { key: "did_not_work", q: "ما الذي لم ينجح؟" },
      { key: "learned", q: "ماذا تعلمت؟" },
      { key: "finance", q: "مراجعة الوضع المالي" },
      { key: "change", q: "ما الذي سأغيره الشهر القادم؟" },
    ],
  },
  quarterly: {
    label: "ربع سنوية",
    questions: [
      { key: "goals_progress", q: "تقدم الأهداف خلال الربع" },
      { key: "projects", q: "حالة المشاريع والعادات" },
      { key: "next_quarter", q: "تحديث الأولويات للربع القادم" },
    ],
  },
  mid_year: {
    label: "منتصف العام",
    questions: [
      { key: "compare", q: "مقارنة التقدم ببداية 2027" },
      { key: "realign", q: "ما الذي يستحق التركيز في النصف الثاني؟" },
    ],
  },
  annual: {
    label: "سنوية",
    questions: [
      { key: "story", q: "قصة عامي في سطور" },
      { key: "proud", q: "أكثر ما أفتخر به" },
      { key: "grateful", q: "أكثر ما أمتن له" },
      { key: "carry_forward", q: "ما أحمله معي للعام القادم" },
    ],
  },
};

export default function ReviewsPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [type, setType] = useState<Review["reviewType"]>("weekly");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const today = toISODate();
  const config = REVIEW_PROMPTS[type];

  async function saveReview(e: React.FormEvent) {
    e.preventDefault();
    const hasAny = Object.values(answers).some((v) => v.trim());
    if (!hasAny) {
      notify("أجب عن سؤال واحد على الأقل قبل الحفظ.", "warning");
      return;
    }
    const now = new Date().toISOString();
    await upsertItem("reviews", {
      id: uid(),
      userId: profile.id,
      reviewType: type,
      periodKey: today,
      answers,
      createdAt: now,
      updatedAt: now,
    });
    setAnswers({});
    notify(`تم حفظ المراجعة الـ${config.label}.`);
  }

  return (
    <div className="space-y-4">
      <PageHeader title="المراجعات والتأملات" subtitle="تأملات يومية وأسبوعية وشهرية وربع سنوية ونصف سنوية وسنوية مترابطة." />

      <Tabs
        items={(Object.keys(REVIEW_PROMPTS) as Review["reviewType"][]).map((k) => ({
          key: k,
          label: REVIEW_PROMPTS[k].label,
        }))}
        active={type}
        onChange={(k) => { setType(k as Review["reviewType"]); setAnswers({}); }}
      />

      <Card>
        <form onSubmit={saveReview} className="space-y-3">
          {config.questions.map((item) => (
            <Field key={item.key} label={item.q}>
              <Textarea
                value={answers[item.key] || ""}
                onChange={(e) => setAnswers({ ...answers, [item.key]: e.target.value })}
                className="min-h-[76px]"
              />
            </Field>
          ))}
          <Button type="submit">حفظ المراجعة ({config.label})</Button>
        </form>
      </Card>

      <div className="space-y-2.5">
        <h2 className="text-sm font-bold text-ink">أرشيف المراجعات ({data.reviews.length})</h2>
        {data.reviews.length === 0 ? (
          <EmptyState title="لا توجد مراجعات محفوظة بعد" />
        ) : (
          data.reviews.map((r) => (
            <Card key={r.id} className="space-y-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Badge tone="primary">{REVIEW_PROMPTS[r.reviewType].label}</Badge>
                  <span className="text-xs text-muted">{r.periodKey}</span>
                </div>
                <button type="button" onClick={() => removeItem("reviews", r.id, true)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </div>
              {Object.entries(r.answers).map(([k, v]) =>
                v ? (
                  <div key={k} className="text-xs">
                    <strong className="text-muted">{REVIEW_PROMPTS[r.reviewType].questions.find((q) => q.key === k)?.q || k}:</strong>{" "}
                    <span className="text-ink">{v}</span>
                  </div>
                ) : null
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
