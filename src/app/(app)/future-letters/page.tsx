"use client";

import React, { useState } from "react";
import { Lock, MailOpen, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/Primitives";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import type { FutureLetter } from "@/types/models";

export default function FutureLettersPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const todayIso = toISODate();
  const [title, setTitle] = useState("رسالة إلى نفسي في نهاية 2027");
  const [content, setContent] = useState("");
  const [kind, setKind] = useState<FutureLetter["letterKind"]>("end_of_year");
  const [unlockDate, setUnlockDate] = useState("2027-12-31");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("futureLetters", {
      id: uid(),
      userId: profile.id,
      title: title.trim() || "رسالة للمستقبل",
      content: content.trim(),
      letterKind: kind,
      unlockDate,
      createdAt: now,
      updatedAt: now,
    });
    setContent("");
    notify("حُفظت رسالتك في كبسولة الزمن.");
  }

  return (
    <div className="space-y-4">
      <PageHeader title="رسائل إلى نفسي" subtitle="اختاري موعد فتح الرسالة. يمكنك فتحها مبكرًا، فالمحتوى غير مشفّر زمنيًا." />

      <Card>
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-1 gap-2">
            <Field label="عنوان الرسالة" className="sm:col-span-2"><Input required value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
            <Field label="تاريخ الفتح"><Input type="date" value={unlockDate} onChange={(e) => setUnlockDate(e.target.value)} /></Field>
          </div>
          <Field label="المناسبة">
            <Select value={kind} onChange={(e) => setKind(e.target.value as FutureLetter["letterKind"])}>
              <option value="end_of_year">نهاية العام</option>
              <option value="birthday">عيد ميلاد</option>
              <option value="milestone">معلم أو هدف</option>
              <option value="custom">تاريخ مخصص</option>
            </Select>
          </Field>
          <Field label="نص الرسالة">
            <Textarea required value={content} onChange={(e) => setContent(e.target.value)} placeholder="إلى نفسي في المستقبل..." className="letter-paper" />
          </Field>
          <Button type="submit">إغلاق الرسالة وحفظها</Button>
        </form>
      </Card>

      {data.futureLetters.length === 0 ? (
        <EmptyState title="لا توجد رسائل بعد" description="ستجدين رسائلك المحفوظة هنا." />
      ) : (
        <div className="space-y-3">
          {data.futureLetters.map((l) => {
            const isUnlocked = Boolean(l.unlockedEarlyAt) || l.unlockDate <= todayIso;
            return (
              <Card key={l.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isUnlocked ? <MailOpen className="h-4 w-4 text-primary" /> : <Lock className="h-4 w-4 text-accent" />}
                    <h3 className="font-bold text-sm">{l.title}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={isUnlocked ? "success" : "accent"}>
                      {isUnlocked ? "مفتوحة" : `تُفتح ${l.unlockDate}`}
                    </Badge>
                    <button type="button" onClick={() => removeItem("futureLetters", l.id, true)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                {isUnlocked ? (
                  <p className="text-sm text-ink whitespace-pre-wrap leading-relaxed rounded-xl bg-bg p-3">{l.content}</p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-alt p-3 text-xs text-muted">
                    <span>محتوى الرسالة مخفي بلطف حتى يحين {l.unlockDate}.</span>
                    <Button size="sm" variant="secondary" onClick={() => upsertItem("futureLetters", { ...l, unlockedEarlyAt: new Date().toISOString() })}>
                      فتح مبكر
                    </Button>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
