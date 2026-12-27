"use client";

import React, { useState } from "react";
import { Heart, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, EmptyState, Field, Input, PageHeader, Tabs, Textarea } from "@/components/ui/Primitives";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

export default function GratitudePage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [period, setPeriod] = useState<"daily" | "weekly">("daily");
  const [g1, setG1] = useState("");
  const [g2, setG2] = useState("");
  const [g3, setG3] = useState("");
  const [goodThing, setGoodThing] = useState("");
  const [selfAppreciation, setSelfAppreciation] = useState("");
  const [bestMoment, setBestMoment] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const items = [g1, g2, g3].map((s) => s.trim()).filter(Boolean);
    if (items.length === 0 && !bestMoment.trim() && !goodThing.trim()) {
      notify("اكتب امتنانًا واحدًا على الأقل.", "warning");
      return;
    }
    const now = new Date().toISOString();
    await upsertItem("gratitudeEntries", {
      id: uid(),
      userId: profile.id,
      entryDate: toISODate(),
      period,
      items,
      goodThing: goodThing.trim(),
      selfAppreciation: selfAppreciation.trim(),
      bestMoment: bestMoment.trim(),
      createdAt: now,
      updatedAt: now,
    });
    setG1("");
    setG2("");
    setG3("");
    setGoodThing("");
    setSelfAppreciation("");
    setBestMoment("");
    notify("حُفظ امتنانك.");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 border-b border-dashed border-line pb-4">
        <div className="space-y-1">
          <p className="text-[11px] font-bold text-primary">نعم اليوم الصغيرة</p>
          <h1 className="font-editorial text-[24px] font-bold text-ink leading-tight">دفتر الامتنان</h1>
          <p className="text-xs text-muted">الامتنان يحوّل التفاصيل العادية إلى ذاكرة دافئة.</p>
        </div>
        <StoryIllustration name="journal-notebook" alt="دفتر الامتنان" size="sm" className="h-16 w-16 rounded-2xl shadow-2xs" priority />
      </div>
      <Tabs items={[{ key: "daily", label: "يومي" }, { key: "weekly", label: "أسبوعي" }]} active={period} onChange={(k) => setPeriod(k as "daily" | "weekly")} />

      <Card>
        <form onSubmit={save} className="space-y-3">
          {period === "daily" ? (
            <>
              <Field label="ثلاثة أشياء أمتن لها اليوم">
                <div className="space-y-2">
                  <Input value={g1} onChange={(e) => setG1(e.target.value)} placeholder="1..." />
                  <Input value={g2} onChange={(e) => setG2(e.target.value)} placeholder="2..." />
                  <Input value={g3} onChange={(e) => setG3(e.target.value)} placeholder="3..." />
                </div>
              </Field>
              <Field label="شيء جميل حدث اليوم"><Input value={goodThing} onChange={(e) => setGoodThing(e.target.value)} /></Field>
              <Field label="شيء أقدّره في نفسي"><Input value={selfAppreciation} onChange={(e) => setSelfAppreciation(e.target.value)} /></Field>
            </>
          ) : (
            <Field label="أجمل لحظة في هذا الأسبوع">
              <Textarea value={bestMoment} onChange={(e) => setBestMoment(e.target.value)} placeholder="صف تلك اللحظة..." />
            </Field>
          )}
          <Button type="submit">حفظ الامتنان</Button>
        </form>
      </Card>

      {data.gratitudeEntries.length === 0 ? (
        <EmptyState icon={<Heart className="h-6 w-6" />} title="ابدأ بامتنان صغير" description="حتى كوب شاي دافئ أو رسالة طيبة يستحق التسجيل." />
      ) : (
        <div className="space-y-2.5">
          {data.gratitudeEntries.map((entry) => (
            <Card key={entry.id} className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted">
                <span>{entry.period === "weekly" ? "أسبوعي" : "يومي"} • {entry.entryDate}</span>
                <button type="button" onClick={() => removeItem("gratitudeEntries", entry.id, true)} className="text-muted hover:text-danger cursor-pointer">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {entry.items.length > 0 ? <ul className="list-disc list-inside text-sm space-y-0.5">{entry.items.map((it, i) => <li key={i}>{it}</li>)}</ul> : null}
              {entry.goodThing ? <p className="text-xs text-ink"><strong>حدث جميل:</strong> {entry.goodThing}</p> : null}
              {entry.selfAppreciation ? <p className="text-xs text-ink"><strong>تقدير الذات:</strong> {entry.selfAppreciation}</p> : null}
              {entry.bestMoment ? <p className="text-sm text-ink">{entry.bestMoment}</p> : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
