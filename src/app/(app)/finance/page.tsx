"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft, Plus } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ProgressBar, SectionHeader } from "@/components/ui/Primitives";
import { diaryImage, Sticker } from "@/components/ui/DiaryArt";
import { summarizeTransactionsByCurrency } from "@/lib/domain/finance";
import { formatDateLocalized, toISODate } from "@/lib/domain/dates";

function formatDzd(amount: number): string {
  return `${amount.toLocaleString("en-US", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })} دج`;
}

export default function FinanceDashboardPage() {
  const { profile, data } = useApp();
  const currency = "DZD" as const;
  const date = toISODate(new Date(), profile.timezone);
  const monthPrefix = date.slice(0, 7);
  const month = formatDateLocalized(date, profile.preferredLanguage, { month: "long", year: "numeric" });

  const summary = summarizeTransactionsByCurrency(data.transactions, currency, monthPrefix);
  const allTime = summarizeTransactionsByCurrency(data.transactions, currency);
  const tools = [
    ["envelopes", "letter", "أظرف المصروف", `${data.envelopes.length} ظرف`],
    ["transactions", "coins", "سجل المعاملات", `${data.transactions.length} معاملة`],
    ["budgets", "calculator", "ميزانية الشهر", ""],
    ["savings", "savings", "الادّخار والالتزامات", `${data.savingsGoals.length} حصّالة`],
  ] as const;

  return (
    <div className="space-y-5">
      <div className="spread">
        <h1 className="hub-title">محفظتي</h1>
        <Link className="index-link" href="/finance/transactions"><Plus size={17}/> معاملة جديدة</Link>
      </div>
      <section className="wallet">
        <div className="wallet-total">
          <div><span>الرصيد المسجّل</span><strong>{formatDzd(allTime.balance)}</strong></div>
          <img src={diaryImage("budget")} alt=""/>
        </div>
        <div className="wallet-month">
          <div>الدخل<strong>{formatDzd(summary.income)}</strong></div>
          <div>المصاريف<strong>{formatDzd(summary.expenses)}</strong></div>
          <time>{month}</time>
        </div>
      </section>
      <nav className="money-tools" aria-label="إدارة الأموال">
        {tools.map(([route, art, label, amount]) =>
          <Link key={route} href={`/finance/${route}`}>
            <Sticker name={art} />
            <strong>{label}</strong><small>{amount}</small>
            <ChevronLeft size={16} className="ltr:rotate-180"/>
          </Link>)}
      </nav>
      <section className="space-y-3">
        <SectionHeader title="أين ذهب مصروفي؟" />
        {summary.byCategory.length === 0 ? (
          <p className="text-xs text-muted py-3">لا توجد مصاريف مسجّلة بالدينار هذا الشهر بعد.</p>
        ) : (
          <div className="space-y-3">
            {summary.byCategory.map((c) => (
              <div key={c.category} className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-ink">{c.category}</span>
                  <span className="text-muted tabular-nums">
                    {formatDzd(c.amount)} · {c.pct}%
                  </span>
                </div>
                <ProgressBar value={c.pct} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
