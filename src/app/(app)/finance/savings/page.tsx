"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, ProgressBar, Select, Tabs } from "@/components/ui/Primitives";
import { estimateMonthlySavingsNeeded, formatMoney } from "@/lib/domain/finance";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import type { CurrencyCode, SavingsGoal } from "@/types/models";

export default function SavingsPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [tab, setTab] = useState("goals");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState("2027-12-31");
  const [challengeType, setChallengeType] = useState<NonNullable<SavingsGoal["challengeType"]>>("emergency_fund");
  const [contribMap, setContribMap] = useState<Record<string, string>>({});

  const [subName, setSubName] = useState("");
  const [subAmt, setSubAmt] = useState("");
  const [subDate, setSubDate] = useState(toISODate());

  const [debtName, setDebtName] = useState("");
  const [debtAmt, setDebtAmt] = useState("");
  const [debtDir, setDebtDir] = useState<"i_owe" | "owed_to_me">("i_owe");

  const [wishTitle, setWishTitle] = useState("");
  const [wishCost, setWishCost] = useState("");

  const currency: CurrencyCode = "DZD";

  return (
    <div className="space-y-4">
      <PageHeader title="الادخار والتحديات والالتزامات" subtitle="حصالات ادخار، تحدي 30 يومًا/52 أسبوعًا، اشتراكات، ديون، وقائمة رغبات." backHref="/finance" />
      <Tabs
        items={[
          { key: "goals", label: "أهداف الادخار" },
          { key: "subs", label: "الاشتراكات والفواتير" },
          { key: "debts", label: "الديون" },
          { key: "wishlist", label: "قائمة الرغبات" },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === "goals" && (
        <div className="space-y-4">
          <Card>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!name.trim() || Number(target) <= 0) return;
                const now = new Date().toISOString();
                await upsertItem("savingsGoals", {
                  id: uid(),
                  userId: profile.id,
                  name: name.trim(),
                  targetAmount: Number(target),
                  savedAmount: 0,
                  currency,
                  deadline,
                  challengeType,
                  color: "#6F8B74",
                  notes: "",
                  contributions: [],
                  createdAt: now,
                  updatedAt: now,
                });
                setName("");
                setTarget("");
                notify("تم إنشاء حصالة الادخار.");
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 gap-2">
                <Field label="اسم الهدف"><Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="صندوق طوارئ، سفر، جهاز..." /></Field>
                <Field label={`المبلغ المستهدف (${currency})`}><Input required type="number" min="1" value={target} onChange={(e) => setTarget(e.target.value)} /></Field>
                <Field label="النوع / التحدي">
                  <Select value={challengeType} onChange={(e) => setChallengeType(e.target.value as typeof challengeType)}>
                    <option value="emergency_fund">صندوق طوارئ</option>
                    <option value="30_day">تحدي ادخار 30 يومًا</option>
                    <option value="52_week">تحدي 52 أسبوعًا</option>
                    <option value="no_spend">تحدي بدون صرف</option>
                    <option value="custom">مخصص</option>
                  </Select>
                </Field>
                <Field label="الموعد المستهدف"><Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
              </div>
              <Button type="submit"><Plus className="h-4 w-4" />إنشاء هدف ادخار</Button>
            </form>
          </Card>

          {data.savingsGoals.length === 0 ? (
            <EmptyState title="ابدأ بأول حصالة ادخار" />
          ) : (
            <div className="grid gap-3">
              {data.savingsGoals.map((sg) => {
                const pct = Math.min(100, Math.round((sg.savedAmount / Math.max(1, sg.targetAmount)) * 100));
                const monthlyNeed = estimateMonthlySavingsNeeded(sg, toISODate());
                return (
                  <Card key={sg.id} className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm">{sg.name}</h3>
                        <p className="text-xs text-muted">{formatMoney(sg.savedAmount, sg.currency)} / {formatMoney(sg.targetAmount, sg.currency)}</p>
                      </div>
                      <button type="button" onClick={() => removeItem("savingsGoals", sg.id, true)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                    </div>
                    <ProgressBar value={pct} />
                    {monthlyNeed !== null && monthlyNeed > 0 ? (
                      <p className="text-[11px] text-muted">المساهمة الشهرية المقترحة: {formatMoney(monthlyNeed, sg.currency)}</p>
                    ) : null}
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min="1"
                        placeholder="أضف مبلغًا..."
                        value={contribMap[sg.id] || ""}
                        onChange={(e) => setContribMap({ ...contribMap, [sg.id]: e.target.value })}
                        className="min-h-[38px]"
                      />
                      <Button
                        size="sm"
                        onClick={async () => {
                          const amt = Number(contribMap[sg.id]);
                          if (!amt || amt <= 0) return;
                          await upsertItem("savingsGoals", {
                            ...sg,
                            savedAmount: Number((sg.savedAmount + amt).toFixed(2)),
                            contributions: [...sg.contributions, { id: uid(), amount: amt, date: toISODate() }],
                          });
                          setContribMap({ ...contribMap, [sg.id]: "" });
                          notify("تمت إضافة المساهمة.");
                        }}
                      >
                        إضافة
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "subs" && (
        <Card className="space-y-3">
          <div className="grid grid-cols-1 gap-2">
            <Input value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="اسم الاشتراك أو الفاتورة..." />
            <Input type="number" min="0" value={subAmt} onChange={(e) => setSubAmt(e.target.value)} placeholder={`المبلغ (${currency})`} />
            <div className="flex gap-2">
              <Input type="date" value={subDate} onChange={(e) => setSubDate(e.target.value)} />
              <Button size="sm" onClick={async () => {
                if (!subName.trim()) return;
                const now = new Date().toISOString();
                await upsertItem("financeSubscriptions", { id: uid(), userId: profile.id, name: subName.trim(), amount: Number(subAmt) || 0, currency, billingCycle: "monthly", nextDueDate: subDate, category: "subscription", isActive: true, notes: "", createdAt: now, updatedAt: now });
                setSubName(""); setSubAmt("");
              }}>+</Button>
            </div>
          </div>
          {data.financeSubscriptions.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded-xl bg-bg px-3 py-2 text-sm">
              <span>{s.name} • {s.nextDueDate}</span>
              <div className="flex items-center gap-2">
                <Badge>{formatMoney(s.amount, s.currency)}</Badge>
                <button type="button" onClick={() => removeItem("financeSubscriptions", s.id)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {tab === "debts" && (
        <Card className="space-y-3">
          <div className="grid grid-cols-1 gap-2">
            <Input value={debtName} onChange={(e) => setDebtName(e.target.value)} placeholder="الجهة أو الشخص..." />
            <Input type="number" min="0" value={debtAmt} onChange={(e) => setDebtAmt(e.target.value)} placeholder={`المبلغ (${currency})`} />
            <div className="flex gap-2">
              <Select value={debtDir} onChange={(e) => setDebtDir(e.target.value as typeof debtDir)}>
                <option value="i_owe">دين عليّ</option>
                <option value="owed_to_me">مستحق لي</option>
              </Select>
              <Button size="sm" onClick={async () => {
                if (!debtName.trim()) return;
                const now = new Date().toISOString();
                await upsertItem("debts", { id: uid(), userId: profile.id, name: debtName.trim(), direction: debtDir, totalAmount: Number(debtAmt) || 0, paidAmount: 0, currency, notes: "", createdAt: now, updatedAt: now });
                setDebtName(""); setDebtAmt("");
              }}>+</Button>
            </div>
          </div>
          {data.debts.map((d) => (
            <div key={d.id} className="flex items-center justify-between rounded-xl bg-bg px-3 py-2 text-sm">
              <span>{d.name} ({d.direction === "i_owe" ? "عليّ" : "لي"})</span>
              <div className="flex items-center gap-2">
                <Badge>{formatMoney(d.totalAmount - d.paidAmount, d.currency)}</Badge>
                <button type="button" onClick={() => removeItem("debts", d.id)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {tab === "wishlist" && (
        <Card className="space-y-3">
          <div className="flex gap-2">
            <Input value={wishTitle} onChange={(e) => setWishTitle(e.target.value)} placeholder="شيء ترغب في شرائه..." />
            <Input type="number" min="0" value={wishCost} onChange={(e) => setWishCost(e.target.value)} placeholder="التكلفة" className="w-28" />
            <Button size="sm" onClick={async () => {
              if (!wishTitle.trim()) return;
              const now = new Date().toISOString();
              await upsertItem("wishlists", { id: uid(), userId: profile.id, title: wishTitle.trim(), estimatedCost: Number(wishCost) || 0, currency, priority: "medium", purchased: false, notes: "", createdAt: now, updatedAt: now });
              setWishTitle(""); setWishCost("");
            }}>+</Button>
          </div>
          {data.wishlists.map((w) => (
            <div key={w.id} className="flex items-center justify-between rounded-xl bg-bg px-3 py-2 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={w.purchased} onChange={() => upsertItem("wishlists", { ...w, purchased: !w.purchased })} />
                <span className={w.purchased ? "line-through text-muted" : ""}>{w.title} ({formatMoney(w.estimatedCost, w.currency)})</span>
              </label>
              <button type="button" onClick={() => removeItem("wishlists", w.id)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
