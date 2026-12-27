"use client";

import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { PrivacyGate } from "@/components/layout/PrivacyGate";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/Primitives";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

export default function DuaJournalPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("شخصي");
  const [notes, setNotes] = useState("");

  async function addDua(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("duaEntries", {
      id: uid(),
      userId: profile.id,
      content: content.trim(),
      category,
      entryDate: toISODate(),
      notes: notes.trim(),
      reflection: "",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    setContent("");
    setNotes("");
    notify("حُفظ دعاؤك في سجلّك الخاص.");
  }

  return (
    <PrivacyGate moduleKey="dua">
      <div className="space-y-4">
        <PageHeader title="دفتر الدعاء" subtitle="اكتبي ما تحبّين الدعاء به." backHref="/spiritual" />

        <Card className="space-y-3">
          <form onSubmit={addDua} className="space-y-3">
            <Field label="الدعاء">
              <Textarea required value={content} onChange={(e) => setContent(e.target.value)} placeholder="اكتب دعاءك بقلب مطمئن..." />
            </Field>
            <div className="grid grid-cols-1 gap-2">
              <Field label="الفئة">
                <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="شخصي">شخصي</option>
                  <option value="عائلة">العائلة والأحبة</option>
                  <option value="صحة">الصحة والعافية</option>
                  <option value="عمل ورزق">العمل والرزق</option>
                  <option value="ثبات وهداية">الثبات والهداية</option>
                </Select>
              </Field>
              <Field label="ملاحظة (اختياري)">
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
              </Field>
            </div>
            <Button type="submit">حفظ في دفتري الخاص</Button>
          </form>
        </Card>

        {data.duaEntries.length === 0 ? (
          <EmptyState title="دفترك الخاص فارغ" description="اكتب أول دعاء تحمله في قلبك لعام 2027." />
        ) : (
          <div className="space-y-2.5">
            {data.duaEntries.map((d) => (
              <Card key={d.id} className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge>{d.category}</Badge>
                    <span className="text-[11px] text-muted">{d.entryDate}</span>
                    {d.status === "answered" ? <Badge tone="success">استُجيبت الحمد لله</Badge> : null}
                  </div>
                  <button type="button" onClick={() => removeItem("duaEntries", d.id, true)} className="text-muted hover:text-danger cursor-pointer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">{d.content}</p>
                {d.notes ? <p className="text-xs text-muted">{d.notes}</p> : null}
                <div className="pt-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      upsertItem("duaEntries", {
                        ...d,
                        status: d.status === "answered" ? "active" : "answered",
                        answeredDate: d.status === "answered" ? undefined : toISODate(),
                      })
                    }
                  >
                    {d.status === "answered" ? "إعادة لقائمة الدعاء" : "استُجيبت الحمد لله"}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </PrivacyGate>
  );
}
