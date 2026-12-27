"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, ProgressBar } from "@/components/ui/Primitives";
import { formatMoney, getBudgetComparison } from "@/lib/domain/finance";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

export default function BudgetsPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const today = toISODate();
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [month, setMonth] = useState(Number(today.slice(5, 7)));
  const currency = "DZD" as const;
  const [category, setCategory] = useState("__total__");
  const [plannedAmount, setPlannedAmount] = useState("");
  const [threshold, setThreshold] = useState("80");

  const comparisons = getBudgetComparison(data.budgets, data.transactions, year, month, currency);

  async function saveBudget(e: React.FormEvent) {
    e.preventDefault();
    const amt = Number(plannedAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const now = new Date().toISOString();
    await upsertItem("budgets", {
      id: uid(),
      userId: profile.id,
      year,
      month,
      category: category.trim() || "__total__",
      currency,
      plannedAmount: amt,
      alertThresholdPct: Math.min(100, Math.max(1, Number(threshold) || 80)),
      createdAt: now,
      updatedAt: now,
    });
    setPlannedAmount("");
    notify("تم حفظ الميزانية.");
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="الميزانية الشهرية"
        subtitle="قارني المخطط بالفعلي بالدينار الجزائري وتلقّي تنبيهات هادئة عند الاقتراب من السقف."
        backHref="/finance"
      />

      <Card>
        <form onSubmit={saveBudget} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Field label="السنة"><Input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} /></Field>
            <Field label="الشهر"><Input type="number" min="1" max="12" value={month} onChange={(e) => setMonth(Number(e.target.value))} /></Field>
            <Field label="الفئة (__total__ للكل)"><Input value={category} onChange={(e) => setCategory(e.target.value)} /></Field>
            <Field label="السقف المخطط (دج)"><Input type="number" min="1" step="1" required value={plannedAmount} onChange={(e) => setPlannedAmount(e.target.value)} /></Field>
          </div>
          <div className="flex items-end gap-2">
            <Field label="تنبيه عند نسبة (%)" className="w-40"><Input type="number" min="1" max="100" value={threshold} onChange={(e) => setThreshold(e.target.value)} /></Field>
            <Button type="submit"><Plus className="h-4 w-4" />حفظ</Button>
          </div>
        </form>
      </Card>

      {comparisons.length === 0 ? (
        <EmptyState title="لم تضف ميزانية لهذا الشهر بعد" />
      ) : (
        <div className="space-y-3">
          {comparisons.map(({ budget, actual, remaining, pct, isOver, isAlert }) => (
            <Card key={budget.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm">{budget.category === "__total__" ? "الميزانية الإجمالية" : budget.category}</h3>
                  {isOver ? <Badge tone="danger">تجاوز السقف</Badge> : isAlert ? <Badge tone="warning">قريب من السقف</Badge> : <Badge tone="success">ضمن الخطة</Badge>}
                </div>
                <button type="button" onClick={() => removeItem("budgets", budget.id, true)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </div>
              <div className="flex flex-wrap justify-between text-xs text-muted tabular-nums">
                <span>المصروف: {formatMoney(actual, currency)}</span>
                <span>المخطط: {formatMoney(budget.plannedAmount, currency)}</span>
                <span>المتبقي: {formatMoney(remaining, currency)}</span>
              </div>
              <ProgressBar value={pct} color={isOver ? "var(--danger)" : isAlert ? "var(--warning)" : "var(--primary)"} />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
