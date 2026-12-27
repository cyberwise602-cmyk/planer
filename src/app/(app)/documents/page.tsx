"use client";

import React, { useMemo, useState } from "react";
import { BellPlus, FileBadge2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  BottomSheet,
  Button,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  Textarea,
} from "@/components/ui/Primitives";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { addDays, toISODate } from "@/lib/domain/dates";
import { getDocumentExpiryStatus } from "@/lib/domain/documents";
import { uid } from "@/lib/utils";
import type { DocumentCategory, DocumentReminder } from "@/types/models";

const DOC_CATEGORIES: { key: DocumentCategory; label: string }[] = [
  { key: "passport", label: "جواز السفر" },
  { key: "national_id", label: "بطاقة التعريف" },
  { key: "driver_license", label: "رخصة السياقة" },
  { key: "car_insurance", label: "تأمين السيارة" },
  { key: "car_inspection", label: "الفحص التقني" },
  { key: "health_card", label: "بطاقة الشفاء / التأمين" },
  { key: "contract", label: "عقد / اشتراك سنوي" },
  { key: "custom", label: "وثيقة أخرى" },
];

export default function DocumentsPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const todayIso = toISODate(new Date(), profile.timezone);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<DocumentReminder | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("passport");
  const [expiryDate, setExpiryDate] = useState("");
  const [remindBeforeDays, setRemindBeforeDays] = useState("30");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  const sorted = useMemo(() => {
    return [...data.documents]
      .map((doc) => ({ doc, st: getDocumentExpiryStatus(doc, todayIso) }))
      .sort((a, b) => a.st.daysLeft - b.st.daysLeft);
  }, [data.documents, todayIso]);

  function openNew() {
    setEditing(null);
    setTitle("");
    setCategory("passport");
    setExpiryDate(addDays(todayIso, 90));
    setRemindBeforeDays("30");
    setReferenceNumber("");
    setNotes("");
    setSheetOpen(true);
  }

  function openEdit(doc: DocumentReminder) {
    setEditing(doc);
    setTitle(doc.title);
    setCategory(doc.category);
    setExpiryDate(doc.expiryDate);
    setRemindBeforeDays(String(doc.remindDaysBefore));
    setReferenceNumber(doc.referenceNumber || "");
    setNotes(doc.notes || "");
    setSheetOpen(true);
  }

  async function saveDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !expiryDate) {
      notify("يرجى إدخال اسم الوثيقة وتاريخ الانتهاء.", "warning");
      return;
    }
    const now = new Date().toISOString();
    await upsertItem("documents", {
      id: editing?.id || uid(),
      userId: profile.id,
      title: title.trim(),
      category,
      expiryDate,
      remindDaysBefore: Math.max(1, Number(remindBeforeDays) || 30),
      referenceNumber: referenceNumber.trim() || undefined,
      notes: notes.trim(),
      createdAt: editing?.createdAt || now,
      updatedAt: now,
    });
    setSheetOpen(false);
    notify(editing ? "تم تحديث الوثيقة." : "تمت إضافة الوثيقة.");
  }

  async function addCalendarAlert(doc: DocumentReminder) {
    const remindDate = addDays(doc.expiryDate, -Math.max(1, doc.remindDaysBefore));
    const now = new Date().toISOString();
    await upsertItem("calendarEvents", {
      id: `doc-ev-${doc.id}`,
      userId: profile.id,
      title: `تجديد: ${doc.title}`,
      description: `تنتهي الوثيقة بتاريخ ${doc.expiryDate}${doc.notes ? ` — ${doc.notes}` : ""}`,
      startAt: `${remindDate}T09:00`,
      endAt: `${remindDate}T09:30`,
      allDay: true,
      timezone: profile.timezone,
      category: "personal_development",
      color: "#A65C43",
      isBirthday: false,
      reminderMinutes: 60,
      notes: doc.notes || "",
      createdAt: now,
      updatedAt: now,
    });
    notify(`أُضيف تذكير للتقويم يوم ${remindDate}.`);
  }

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="الوثائق والتجديدات"
        subtitle="تتبّع تواريخ انتهاء الجواز، التأمين، الرخصة، والعقود السنوية بهدوء."
        action={
          <button
            type="button"
            onClick={openNew}
            aria-label="إضافة وثيقة"
            className="h-9 w-9 flex items-center justify-center rounded-full bg-primary text-primary-text cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        }
      />

      <div className="rounded-2xl bg-surface-alt/70 px-3.5 py-2.5 flex items-center gap-2 text-[11px] text-muted">
        <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
        <span>تُحفظ بياناتك محليًا على جهازك فقط — لا تضع أرقامًا سرية إذا لم ترغب.</span>
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center text-center py-5 space-y-3">
          <StoryIllustration name="calendar-desk" alt="الوثائق والتجديدات" size="lg" className="h-36 w-36 rounded-3xl" priority />
          <h2 className="font-editorial text-xl font-bold text-ink">لا وثائق مسجّلة بعد</h2>
          <p className="text-xs text-muted max-w-[260px] leading-relaxed">
            أضف تاريخ انتهاء جواز السفر أو تأمين السيارة لتصلك إشارة قبل موعد التجديد.
          </p>
          <Button size="sm" onClick={openNew}>إضافة أول وثيقة</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map(({ doc, st }) => {
            const cat = DOC_CATEGORIES.find((c) => c.key === doc.category) || DOC_CATEGORIES[7];
            const pillClass =
              st.status === "expired"
                ? "bg-danger/15 text-danger"
                : st.status === "urgent"
                  ? "bg-warning/18 text-warning"
                  : st.status === "soon"
                    ? "bg-primary/14 text-primary"
                    : "bg-surface-alt text-muted";

            return (
              <div key={doc.id} className="rounded-2xl bg-surface border border-ink/8 p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(doc)}
                    className="flex items-start gap-2.5 text-start min-w-0 flex-1 cursor-pointer"
                  >
                    <span
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-alt text-primary"
                    >
                      <FileBadge2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-ink truncate">{doc.title}</h3>
                      <p className="text-[11px] text-muted">
                        {cat.label} · ينتهي في <span className="tabular-nums font-medium">{doc.expiryDate}</span>
                      </p>
                      {doc.notes ? <p className="text-[11px] text-muted/85 mt-1 line-clamp-1">{doc.notes}</p> : null}
                    </div>
                  </button>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${pillClass}`}>
                    {st.labelAr}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-ink/7">
                  <button
                    type="button"
                    onClick={() => addCalendarAlert(doc)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-primary cursor-pointer"
                  >
                    <BellPlus className="h-3.5 w-3.5" />
                    <span>تذكير قبل {doc.remindDaysBefore} يومًا</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem("documents", doc.id)}
                    aria-label="حذف الوثيقة"
                    className="p-1.5 text-muted/50 hover:text-danger cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={editing ? "تعديل الوثيقة" : "وثيقة جديدة"}>
        <form onSubmit={saveDoc} className="space-y-3.5">
          <Field label="اسم الوثيقة">
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: جواز السفر، تأمين السيارة" />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="الفئة">
              <Select value={category} onChange={(e) => setCategory(e.target.value as DocumentCategory)}>
                {DOC_CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>{c.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="تاريخ الانتهاء">
              <Input required type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="التنبيه قبل (أيام)">
              <Input type="number" min="1" max="365" value={remindBeforeDays} onChange={(e) => setRemindBeforeDays(e.target.value)} />
            </Field>
            <Field label="مرجع مختصر (اختياري)">
              <Input value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} placeholder="اختياري" />
            </Field>
          </div>
          <Field label="ملاحظات التجديد">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="الوثائق المطلوبة للتجديد أو المكتب..." className="min-h-[70px]" />
          </Field>
          <Button type="submit" className="w-full">حفظ الوثيقة</Button>
        </form>
      </BottomSheet>
    </div>
  );
}
