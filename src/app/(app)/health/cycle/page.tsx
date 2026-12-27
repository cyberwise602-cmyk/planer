"use client";

import React, { useState } from "react";
import { Shield, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { PrivacyGate } from "@/components/layout/PrivacyGate";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/Primitives";
import { estimateNextCycle } from "@/lib/domain/cycle";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

export default function CycleTrackerPage() {
  const { profile, preferences, data, updatePreferences, upsertItem, removeItem, notify } = useApp();
  const [startDate, setStartDate] = useState(toISODate());
  const [endDate, setEndDate] = useState("");
  const [flowLevel, setFlowLevel] = useState<"light" | "medium" | "heavy" | "spotting">("medium");
  const [symptoms, setSymptoms] = useState("");
  const [notes, setNotes] = useState("");

  if (!preferences.enabledModules.cycle) {
    return (
      <div className="space-y-4">
        <PageHeader title="متتبع الدورة الشهرية (اختياري)" backHref="/health" />
        <Card className="mx-auto max-w-md text-center space-y-4 p-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/12 text-primary">
            <Shield className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-ink">هذا القسم معطل افتراضيًا ولا يُفترض احتياجك إليه</h2>
          <p className="text-xs text-muted leading-relaxed">
            يمكنك تفعيله يدويًا. تبقى بياناته معزولة تمامًا ولا تُشارك مع أي وحدة أخرى أو الذكاء الاصطناعي دون موافقة صريحة منفصلة.
          </p>
          <Button
            onClick={() => updatePreferences({ enabledModules: { ...preferences.enabledModules, cycle: true } })}
          >
            تفعيل القسم يدويًا
          </Button>
        </Card>
      </div>
    );
  }

  const estimate = estimateNextCycle(data.cycleEntries);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date().toISOString();
    await upsertItem("cycleEntries", {
      id: uid(),
      userId: profile.id,
      startDate,
      endDate: endDate || undefined,
      flowLevel,
      symptoms: symptoms.split("،").map((s) => s.trim()).filter(Boolean),
      notes: notes.trim(),
      createdAt: now,
      updatedAt: now,
    });
    setEndDate("");
    setSymptoms("");
    setNotes("");
    notify("تم الحفظ بخصوصية تامة.");
  }

  return (
    <PrivacyGate moduleKey="cycle">
      <div className="space-y-4">
        <PageHeader
          title="متتبع الدورة الشهرية"
          subtitle="معزول وخاص تمامًا."
          backHref="/health"
          action={
            <Button size="sm" variant="outline" onClick={() => updatePreferences({ enabledModules: { ...preferences.enabledModules, cycle: false } })}>
              إخفاء القسم
            </Button>
          }
        />

        <Card className="border-warning/30 bg-warning/8 text-xs leading-relaxed text-ink space-y-1">
          <p className="font-semibold">تنويه مهم</p>
          <p>{estimate.disclaimer}</p>
        </Card>

        {estimate.estimatedNextStart ? (
          <Card className="grid grid-cols-3 gap-2 text-center">
            <div><p className="text-[11px] text-muted">الموعد التقديري القادم</p><p className="text-sm font-bold text-primary mt-0.5">{estimate.estimatedNextStart}</p></div>
            <div><p className="text-[11px] text-muted">متوسط الدورة</p><p className="text-sm font-bold mt-0.5">{estimate.averageCycleLength ?? 28} يوم</p></div>
            <div><p className="text-[11px] text-muted">متوسط المدة</p><p className="text-sm font-bold mt-0.5">{estimate.averagePeriodLength ?? "-"} أيام</p></div>
          </Card>
        ) : null}

        <Card>
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="تاريخ البداية"><Input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} /></Field>
              <Field label="تاريخ النهاية (اختياري)"><Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></Field>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="الشدة">
                <Select value={flowLevel} onChange={(e) => setFlowLevel(e.target.value as typeof flowLevel)}>
                  <option value="light">خفيف</option>
                  <option value="medium">متوسط</option>
                  <option value="heavy">غزير</option>
                  <option value="spotting">خفيف جدًا</option>
                </Select>
              </Field>
              <Field label="الأعراض (مفصولة بفاصلة)"><Input value={symptoms} onChange={(e) => setSymptoms(e.target.value)} /></Field>
            </div>
            <Field label="ملاحظات"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[64px]" /></Field>
            <Button type="submit">حفظ السجل</Button>
          </form>
        </Card>

        {data.cycleEntries.length === 0 ? (
          <EmptyState title="لا توجد سجلات بعد" />
        ) : (
          <div className="space-y-2">
            {data.cycleEntries.map((c) => (
              <Card key={c.id} className="p-3.5 flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{c.startDate} {c.endDate ? `→ ${c.endDate}` : ""}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {c.flowLevel ? <Badge>{c.flowLevel}</Badge> : null}
                    {c.symptoms.map((s) => <Badge key={s} tone="neutral">{s}</Badge>)}
                  </div>
                </div>
                <button type="button" onClick={() => removeItem("cycleEntries", c.id, true)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PrivacyGate>
  );
}
