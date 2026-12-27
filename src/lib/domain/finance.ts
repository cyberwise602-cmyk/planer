import type { Budget, CurrencyCode, SavingsGoal, Transaction } from "@/types/models";

const CURRENCY_DECIMALS: Record<CurrencyCode, number> = {
  DZD: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
  MAD: 2,
  TND: 3,
  SAR: 2,
  AED: 2,
  EGP: 2,
};

export function toMinorUnits(amount: number, currency: CurrencyCode = "DZD"): number {
  const factor = Math.pow(10, CURRENCY_DECIMALS[currency] ?? 2);
  return Math.round((Number.isFinite(amount) ? amount : 0) * factor);
}

export function fromMinorUnits(minor: number, currency: CurrencyCode = "DZD"): number {
  const factor = Math.pow(10, CURRENCY_DECIMALS[currency] ?? 2);
  return minor / factor;
}

export function addAmounts(amounts: number[], currency: CurrencyCode = "DZD"): number {
  const totalMinor = amounts.reduce((sum, amt) => sum + toMinorUnits(amt, currency), 0);
  return fromMinorUnits(totalMinor, currency);
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode = "DZD",
  locale: "ar" | "en" | "fr" = "ar"
): string {
  const loc = locale === "ar" ? "ar-DZ-u-nu-latn" : locale === "fr" ? "fr-FR" : "en-US";
  const decimals = CURRENCY_DECIMALS[currency] ?? 2;
  try {
    return new Intl.NumberFormat(loc, {
      style: "currency",
      currency,
      minimumFractionDigits: amount % 1 === 0 ? 0 : decimals,
      maximumFractionDigits: decimals,
    }).format(amount);
  } catch {
    return `${amount.toFixed(decimals)} ${currency}`;
  }
}

export interface CurrencySummary {
  currency: CurrencyCode;
  income: number;
  expenses: number;
  transfers: number;
  balance: number;
  byCategory: { category: string; amount: number; pct: number }[];
}

/**
 * Strictly computes financial totals per single currency.
 * Never silently mixes different currencies together.
 */
export function summarizeTransactionsByCurrency(
  transactions: Transaction[],
  currency: CurrencyCode,
  monthPrefix?: string
): CurrencySummary {
  const filtered = transactions.filter(
    (t) => t.currency === currency && (!monthPrefix || t.txDate.startsWith(monthPrefix))
  );

  let incomeMinor = 0;
  let expenseMinor = 0;
  let transferMinor = 0;
  const categoryMap = new Map<string, number>();

  for (const tx of filtered) {
    const minor = toMinorUnits(tx.amount, currency);
    if (tx.kind === "income") {
      incomeMinor += minor;
    } else if (tx.kind === "expense") {
      expenseMinor += minor;
      categoryMap.set(tx.category, (categoryMap.get(tx.category) ?? 0) + minor);
    } else {
      transferMinor += minor;
    }
  }

  const byCategory = Array.from(categoryMap.entries())
    .map(([category, minor]) => ({
      category,
      amount: fromMinorUnits(minor, currency),
      pct: expenseMinor > 0 ? Math.round((minor / expenseMinor) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    currency,
    income: fromMinorUnits(incomeMinor, currency),
    expenses: fromMinorUnits(expenseMinor, currency),
    transfers: fromMinorUnits(transferMinor, currency),
    balance: fromMinorUnits(incomeMinor - expenseMinor, currency),
    byCategory,
  };
}

export function getBudgetComparison(
  budgets: Budget[],
  transactions: Transaction[],
  year: number,
  month: number,
  currency: CurrencyCode
) {
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  const summary = summarizeTransactionsByCurrency(transactions, currency, prefix);
  const relevant = budgets.filter(
    (b) => b.year === year && b.month === month && b.currency === currency
  );
  const categorySpend = new Map(summary.byCategory.map((c) => [c.category, c.amount]));

  return relevant.map((b) => {
    const actual = b.category === "__total__" ? summary.expenses : (categorySpend.get(b.category) ?? 0);
    const remainingMinor = toMinorUnits(b.plannedAmount, currency) - toMinorUnits(actual, currency);
    const pct = b.plannedAmount > 0 ? Math.round((actual / b.plannedAmount) * 100) : 0;
    return {
      budget: b,
      actual,
      remaining: fromMinorUnits(remainingMinor, currency),
      pct,
      isOver: actual > b.plannedAmount,
      isAlert: pct >= b.alertThresholdPct,
    };
  });
}

export function estimateMonthlySavingsNeeded(goal: SavingsGoal, todayIso: string): number | null {
  const remainingMinor = toMinorUnits(goal.targetAmount, goal.currency) - toMinorUnits(goal.savedAmount, goal.currency);
  if (remainingMinor <= 0) return 0;
  if (!goal.deadline) return null;
  const now = new Date(`${todayIso}T12:00:00`);
  const end = new Date(`${goal.deadline}T12:00:00`);
  const diffMonths = Math.max(1, (end.getFullYear() - now.getFullYear()) * 12 + (end.getMonth() - now.getMonth()));
  return fromMinorUnits(Math.ceil(remainingMinor / diffMonths), goal.currency);
}

export function transactionsToCSV(transactions: Transaction[]): string {
  const escape = (v: string | number | boolean | undefined) => {
    const s = String(v ?? "");
    return `"${s.replaceAll('"', '""')}"`;
  };
  const header = ["date", "kind", "amount", "currency", "category", "description", "payment_method", "notes"];
  const rows = transactions.map((t) =>
    [t.txDate, t.kind, t.amount, t.currency, t.category, t.description, t.paymentMethod, t.notes]
      .map(escape)
      .join(",")
  );
  return "\uFEFF" + [header.join(","), ...rows].join("\n");
}
