"use client";

import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, EmptyState, Field, Input, PageHeader, Textarea } from "@/components/ui/Primitives";
import { getSleepDurationMinutes, toISODate } from "@/lib/domain/dates";

export default function SleepTrackerPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [date, setDate] = useState(toISODate());
  const [bedtime, setBedtime] = useState("23:00");
  const [wakeTime, setWakeTime] = useState("06:30");
  const [quality, setQuality] = useState(4);
  const [notes, setNotes] = useState("");

  const duration = getSleepDurationMinutes(bedtime, wakeTime);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date().toISOString();
    await upsertItem("sleepEntries", {
      id: `sleep-${date}`,
      userId: profile.id,
      entryDate: date,
      bedtime,
      wakeTime,
      durationMinutes: duration,
      quality,
      notes: notes.trim(),
      createdAt: now,
      updatedAt: now,
    });
    setNotes("");
    notify("تم حفظ سجل النوم.");
  }

  return (
    <div className="space-y-4">
      <PageHeader title="سجلّ النوم" subtitle="سجّلي وقت نومك واستيقاظك لمعرفة مدة نومك." backHref="/health" />
      <Card>
        <form onSubmit={save} className="space-y-3">
          <div className="sleep-fields">
            <Field label="التاريخ"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="وقت النوم"><Input type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)} /></Field>
            <Field label="وقت الاستيقاظ"><Input type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} /></Field>
          </div>
          <output className="sleep-duration" aria-live="polite">
            <span>مدة النوم</span>
            <strong>{Math.floor(duration / 60)} س · {duration % 60} د</strong>
          </output>
          <Field label={`جودة النوم (${quality}/5)`}>
            <input type="range" min={1} max={5} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="accent-primary" />
          </Field>
          <Field label="ملاحظات"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[64px]" /></Field>
          <Button type="submit">حفظ سجلّ النوم</Button>
        </form>
      </Card>

      {data.sleepEntries.length === 0 ? (
        <EmptyState title="لا توجد سجلات نوم بعد" />
      ) : (
        <div className="space-y-2">
          {data.sleepEntries.map((s) => (
            <Card key={s.id} className="p-3.5 flex items-center justify-between text-sm">
              <div>
                <p className="font-semibold">{s.entryDate} — {(s.durationMinutes / 60).toFixed(1)} ساعة</p>
                <p className="text-xs text-muted">{s.bedtime} ← {s.wakeTime} • الجودة: {s.quality}/5</p>
              </div>
              <button type="button" onClick={() => removeItem("sleepEntries", s.id, true)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
