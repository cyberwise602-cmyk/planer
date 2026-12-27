"use client";

import React, { useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select } from "@/components/ui/Primitives";
import { formatMoney, transactionsToCSV } from "@/lib/domain/finance";
import { toISODate } from "@/lib/domain/dates";
import { downloadBlob, uid } from "@/lib/utils";
import type { Transaction } from "@/types/models";

export default function TransactionsPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [kind, setKind] = useState<Transaction["kind"]>("expense");
  const [amount, setAmount] = useState("");
  const currency = "DZD" as const;
  const [category, setCategory] = useState("مقاضي");
  const [description, setDescription] = useState("");
  const [txDate, setTxDate] = useState(toISODate());
  const [paymentMethod, setPaymentMethod] = useState("cash");

  async function addTx(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) {
      notify("أدخلي مبلغًا صحيحًا أكبر من صفر.", "warning");
      return;
    }
    const now = new Date().toISOString();
    await upsertItem("transactions", {
      id: uid(),
      userId: profile.id,
      kind,
      amount: Number(num.toFixed(2)),
      currency,
      category: category.trim() || "عام",
      description: description.trim() || category.trim(),
      txDate,
      paymentMethod,
      isRecurring: false,
      notes: "",
      createdAt: now,
      updatedAt: now,
    });
    setAmount("");
    setDescription("");
    notify("تم تسجيل المعاملة بالدينار الجزائري.");
  }

  const list = [...data.transactions].sort((a, b) => b.txDate.localeCompare(a.txDate));

  return (
    <div className="space-y-4">
      <PageHeader
        title="المعاملات المالية"
        subtitle="دخل، مصاريف، وتحويلات مع تصدير CSV."
        backHref="/finance"
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              downloadBlob(transactionsToCSV(list), "my2027-transactions.csv", "text/csv;charset=utf-8");
              notify("تم تصدير المعاملات (CSV).");
            }}
          >
            <Download className="h-4 w-4" />
            <span>CSV</span>
          </Button>
        }
      />

      <Card>
        <form onSubmit={addTx} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {(["expense", "income", "transfer"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`min-h-[40px] rounded-2xl border text-xs font-semibold cursor-pointer ${
                  kind === k ? "bg-primary text-primary-text border-primary" : "bg-bg text-muted border-line"
                }`}
              >
                {k === "expense" ? "مصروف" : k === "income" ? "دخل" : "تحويل"}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label="المبلغ (دج)"><Input type="number" step="1" min="0" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" /></Field>
            <Field label="التاريخ"><Input type="date" value={txDate} onChange={(e) => setTxDate(e.target.value)} /></Field>
          </div>
          <div className="grid grid-cols-1 gap-2">
            <Field label="الفئة"><Input value={category} onChange={(e) => setCategory(e.target.value)} /></Field>
            <Field label="الوصف"><Input value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
            <Field label="طريقة الدفع">
              <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                <option value="cash">نقدي</option>
                <option value="card">بطاقة / CIB / الذهبية</option>
                <option value="transfer">تحويل بنكي / بريدي</option>
              </Select>
            </Field>
          </div>
          <Button type="submit"><Plus className="h-4 w-4" />تسجيل المعاملة</Button>
        </form>
      </Card>

      {list.length === 0 ? (
        <EmptyState title="لا توجد معاملات مسجلة" />
      ) : (
        <div className="space-y-2">
          {list.map((t) => (
            <Card key={t.id} className="p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink truncate">{t.description || t.category}</p>
                <p className="text-xs text-muted">{t.txDate} • {t.category} • {t.paymentMethod}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge tone={t.kind === "income" ? "success" : t.kind === "expense" ? "danger" : "neutral"} className="tabular-nums">
                  {t.kind === "income" ? "+" : t.kind === "expense" ? "-" : ""}{formatMoney(t.amount, t.currency)}
                </Badge>
                <button type="button" onClick={() => removeItem("transactions", t.id, true)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
