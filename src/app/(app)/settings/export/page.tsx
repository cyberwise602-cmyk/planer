"use client";
import {Connections} from "@/components/planner/Connections";
import Link from "next/link";
import {LocalHistory} from "@/components/layout/LocalHistory";

import React, { useMemo, useRef, useState } from "react";
import { CheckCircle2, Download, Printer, ShieldCheck, Upload } from "lucide-react";
import { LocalDataConfirmation } from "@/components/layout/LocalDataConfirmation";
import { useApp } from "@/context/AppContext";
import { Button, PageHeader, SectionHeader } from "@/components/ui/Primitives";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { transactionsToCSV } from "@/lib/domain/finance";
import { exportEventsToICS } from "@/lib/domain/ics";
import { downloadBlob } from "@/lib/utils";
import { toISODate } from "@/lib/domain/dates";

export default function ExportPage() {
  const { data, exportAllDataJSON, notify } = useApp();
  const [backup, setBackup] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [include, setInclude] = useState({
    journal: true,
    health: true,
    cycle: false,
    spiritual: true,
    finance: true,
  });

  const totalRecords = useMemo(() => {
    return Object.values(data).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0);
  }, [data]);

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="النسخ الاحتياطي والتصدير"
        subtitle="احمِ خطتك لسنة 2027 بنسخة احتياطية كاملة على جهازك أو استعدها في أي وقت."
        backHref="/settings"
      />

      <LocalHistory/>
      <Connections/>
      <Link href="/print-planner" className="index-link"><Printer size={18}/>طباعة مفكّرتي السنوية وحفظ PDF</Link>
      {/* Backup Hero */}
      <section className="alive-card flex items-center justify-between gap-3 bg-surface-alt">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            ملكية كاملة لبياناتك
          </span>
          <h2 className="font-editorial text-xl font-bold text-ink">
            {totalRecords} سجلًا محفوظًا محليًا
          </h2>
          <p className="text-xs text-ink/75">
            {lastBackupAt ? `آخر نسخة صُدّرت: ${lastBackupAt}` : "احتفظ بنسخة JSON أسبوعيًا أو قبل تغيير هاتفك."}
          </p>
        </div>
        <StoryIllustration name="calendar-desk" alt="نسخة احتياطية" size="sm" className="h-16 w-16 rounded-2xl" />
      </section>

      {/* Selective Privacy Checkboxes + JSON Backup / Restore */}
      <section className="alive-card bg-surface space-y-4">
        <SectionHeader title="النسخة الاحتياطية الكاملة (JSON)" withDot />
        <p className="text-xs text-muted">يشمل خيار اليوميات الدفاتر الشخصية. عند استبعاد المال تُستبعد دفاتر الادخار والرحلات والمناسبات والعيد والعروسة أيضًا. تبقى النصوص المنسوخة للمهام والتقويم ضمن النسخة.</p>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {(
            [
              ["journal", "اليوميات والدفاتر والصور والتزيين والمزاج"],
              ["health", "الصحة والنوم والماء"],
              ["cycle", "الدورة الشهرية"],
              ["spiritual", "الروحانيات والأذكار ورمضان"],
              ["finance", "المالية والأظرف والادخار"],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 rounded-2xl bg-bg p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={include[k]}
                onChange={(e) => setInclude({ ...include, [k]: e.target.checked })}
              />
              <span className="leading-snug">{label}</span>
            </label>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <Button
            onClick={() => {
              const iso = toISODate();
              downloadBlob(exportAllDataJSON(include), `my2027-backup-${iso}.json`, "application/json");
              setLastBackupAt(iso);
              notify("تم تنزيل النسخة الاحتياطية (JSON) بنجاح.");
            }}
          >
            <Download className="h-4 w-4" />
            <span>حفظ نسخة (JSON)</span>
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" />
            <span>استعادة نسخة</span>
          </Button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={event => {
            setBackup(event.target.files?.[0] ?? null);
            event.target.value = "";
          }} />
          {backup && <LocalDataConfirmation action="restore" file={backup} onClose={() => setBackup(null)} />}
        </div>

        {lastBackupAt ? (
          <p className="inline-flex items-center gap-1.5 text-xs text-primary font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            تم حفظ ملف النسخة الاحتياطية في مجلد التنزيلات.
          </p>
        ) : null}
      </section>

      {/* Additional Formats */}
      <section className="alive-card bg-surface space-y-3">
        <SectionHeader title="صيغ إضافية للتصدير" withDot />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              downloadBlob(transactionsToCSV(data.transactions), `my2027-transactions.csv`, "text/csv;charset=utf-8");
              notify("تم تصدير جدول المالية (CSV).");
            }}
          >
            CSV (جدول المالية)
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              downloadBlob(exportEventsToICS(data.calendarEvents), `my2027-calendar.ics`, "text/calendar;charset=utf-8");
              notify("تم تصدير مواعيد التقويم (ICS).");
            }}
          >
            ICS (التقويم)
          </Button>
        </div>
      </section>

      {/* Printable RTL PDF */}
      <section className="alive-card bg-surface space-y-3">
        <div className="flex items-center justify-between gap-2">
          <SectionHeader title="طباعة PDF عربية RTL" withDot />
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            <span>طباعة / PDF</span>
          </Button>
        </div>
        <p className="text-xs text-muted">
          يمكنك طباعة المخطط اليومي أو الأسبوعي أو الشهري أو السنوي أو إمساكية رمضان مباشرة بدعم عربي RTL مثالي.
        </p>
        <div className="rounded-2xl border border-dashed border-ink/15 bg-bg p-4 space-y-1.5 text-xs">
          <p className="font-bold text-sm text-ink">ملخص مفكّرتك ({toISODate()})</p>
          <p>الأهداف النشطة: {data.goals.filter((g) => g.status === "active").length}</p>
          <p>المهام المفتوحة: {data.tasks.filter((t) => !t.deletedAt && t.status !== "completed").length}</p>
          <p>العادات النشطة: {data.habits.filter((h) => !h.isArchived).length}</p>
          <p>العدّادات التنازلية: {data.countdowns.length}</p>
          <p>الوثائق المتتبَّعة: {data.documents.length}</p>
        </div>
      </section>
    </div>
  );
}
