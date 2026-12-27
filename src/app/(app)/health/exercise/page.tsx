"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/Primitives";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

export default function ExercisePage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [activityType, setActivityType] = useState("walking");
  const [duration, setDuration] = useState("30");
  const [isOutdoor, setIsOutdoor] = useState(true);
  const [isRestDay, setIsRestDay] = useState(false);
  const [notes, setNotes] = useState("");

  async function addEntry(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date().toISOString();
    await upsertItem("exerciseEntries", {
      id: uid(),
      userId: profile.id,
      entryDate: toISODate(),
      activityType: isRestDay ? "rest" : activityType,
      title: isRestDay ? "يوم راحة" : activityType,
      durationMinutes: isRestDay ? 0 : Math.max(0, Number(duration) || 0),
      isRestDay,
      isOutdoor,
      notes: notes.trim(),
      createdAt: now,
      updatedAt: now,
    });
    setNotes("");
    notify(isRestDay ? "تم تسجيل يوم الراحة." : "تم تسجيل النشاط البدني.");
  }

  return (
    <div className="space-y-4">
      <PageHeader title="الرياضة والحركة" subtitle="سجّلي نشاطك أو اختاري يوم راحة." backHref="/health" />

      <Card>
        <form onSubmit={addEntry} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Field label="النشاط">
              <Select value={activityType} onChange={(e) => setActivityType(e.target.value)} disabled={isRestDay}>
                <option value="walking">مشي</option>
                <option value="stretching">تمدد</option>
                <option value="home_workout">تمرين منزلي</option>
                <option value="gym">نادي رياضي</option>
                <option value="yoga">يوغا</option>
                <option value="custom">مخصص</option>
              </Select>
            </Field>
            <Field label="المدة (دقيقة)">
              <Input type="number" min="0" value={duration} onChange={(e) => setDuration(e.target.value)} disabled={isRestDay} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={isOutdoor} onChange={(e) => setIsOutdoor(e.target.checked)} />في الهواء الطلق</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={isRestDay} onChange={(e) => setIsRestDay(e.target.checked)} />يوم راحة</label>
          </div>
          <Field label="ملاحظات"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[64px]" /></Field>
          <Button type="submit"><Plus className="h-4 w-4" />تسجيل</Button>
        </form>
      </Card>

      {data.exerciseEntries.length === 0 ? (
        <EmptyState title="لا توجد أنشطة مسجلة" description="ابدأ بمشية قصيرة لمدة 15 دقيقة." />
      ) : (
        <div className="space-y-2">
          {data.exerciseEntries.map((ex) => (
            <Card key={ex.id} className="p-3.5 flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{ex.title}</span>
                  {ex.isRestDay ? <Badge tone="accent">راحة</Badge> : <Badge tone="primary">{ex.durationMinutes} د</Badge>}
                </div>
                <p className="text-xs text-muted">{ex.entryDate} {ex.notes ? `• ${ex.notes}` : ""}</p>
              </div>
              <button type="button" onClick={() => removeItem("exerciseEntries", ex.id, true)} className="text-muted hover:text-danger cursor-pointer">
                <Trash2 className="h-4 w-4" />
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
