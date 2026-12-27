"use client";

import React, { useState } from "react";
import { Check, Coffee, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, EmptyState, Field, Input, PageHeader, Textarea } from "@/components/ui/Primitives";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

const SUGGESTIONS = [
  "قراءة في مكان هادئ",
  "مشية قصيرة في الطبيعة",
  "زيارة مقهى جديد",
  "تجربة هواية فنية",
  "مشاهدة فيلم مفضل",
  "يوم راحة تامة دون خطط",
  "استكشاف مكان جديد في مدينتي",
];

export default function DatesWithMyselfPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [activity, setActivity] = useState("");
  const [date, setDate] = useState(toISODate());
  const [budget, setBudget] = useState("0");
  const [notes, setNotes] = useState("");

  async function addDate(e: React.FormEvent) {
    e.preventDefault();
    if (!activity.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("selfCareDates", {
      id: uid(),
      userId: profile.id,
      date,
      activity: activity.trim(),
      budget: Number(budget) || 0,
      currency: profile.preferredCurrency,
      notes: notes.trim(),
      reflection: "",
      completed: false,
      createdAt: now,
      updatedAt: now,
    });
    setActivity("");
    setNotes("");
    notify("حُفظ موعدك اللطيف مع نفسك.");
  }

  return (
    <div className="space-y-4">
      <PageHeader title="موعد مع نفسي" subtitle="ماذا تحبّين أن تفعلي في وقتك الخاص؟" />

      <div className="flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setActivity(s)}
            aria-pressed={activity === s} className="activity-option"
          >
            + {s}
          </button>
        ))}
      </div>

      <Card>
        <form onSubmit={addDate} className="space-y-3">
          <div className="grid grid-cols-1 gap-2">
            <Field label="النشاط" className="sm:col-span-2"><Input required value={activity} onChange={(e) => setActivity(e.target.value)} /></Field>
            <Field label="التاريخ"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          </div>
          <div className="grid grid-cols-1 gap-2">
            <Field label={`الميزانية الاختيارية (${profile.preferredCurrency})`}><Input type="number" min="0" value={budget} onChange={(e) => setBudget(e.target.value)} /></Field>
            <Field label="ملاحظة" className="sm:col-span-2"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[44px]" /></Field>
          </div>
          <Button type="submit"><Plus className="h-4 w-4" />جدولة موعد مع نفسي</Button>
        </form>
      </Card>

      {data.selfCareDates.length === 0 ? (
        <EmptyState icon={<Coffee className="h-6 w-6" />} title="اختاري نشاطًا يُسعدك هذا الأسبوع" />
      ) : (
        <div className="space-y-2">
          {data.selfCareDates.map((d) => (
            <Card key={d.id} className="p-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => upsertItem("selfCareDates", { ...d, completed: !d.completed })}
                  className={`h-6 w-6 shrink-0 rounded-full border-2 flex items-center justify-center cursor-pointer ${d.completed ? "bg-primary border-primary text-primary-text" : "border-primary/60"}`}
                >
                  {d.completed ? <Check className="h-3.5 w-3.5" /> : null}
                </button>
                <div className="min-w-0">
                  <p className={`text-sm font-semibold ${d.completed ? "line-through text-muted" : ""}`}>{d.activity}</p>
                  <p className="text-xs text-muted">{d.date} {d.budget > 0 ? `• ${d.budget} ${d.currency}` : ""}</p>
                </div>
              </div>
              <button type="button" onClick={() => removeItem("selfCareDates", d.id, true)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
