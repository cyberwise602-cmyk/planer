"use client";

import React, { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Check, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import {
  BottomSheet,
  Button,
  Field,
  Input,
  PageHeader,
  ProgressBar,
  SectionHeader,
} from "@/components/ui/Primitives";
import { Sticker, type StickerName } from "@/components/ui/DiaryArt";
import { triggerCelebration } from "@/components/ui/CelebrationHost";
import { toISODate } from "@/lib/domain/dates";
import { fromMinorUnits, toMinorUnits } from "@/lib/domain/finance";
import { uid } from "@/lib/utils";
import type { MoneyEnvelope } from "@/types/models";

import styles from "./envelopes.module.css";

const CURRENCY = "DZD" as const;

function formatDzd(amount: number): string {
  return `${amount.toLocaleString("en-US", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })} دج`;
}

const PASTEL_PALETTES = [
  { color: "#D46B84", label: "وردي" },
  { color: "#D97F62", label: "خوخي" },
  { color: "#8E69AE", label: "خزامي" },
  { color: "#3D856E", label: "نعناعي" },
  { color: "#C48A3B", label: "عسلي" },
  { color: "#5482A6", label: "سماوي" },
];

const ENVELOPE_PRESETS = [
  { name: "مقاضي ومونة", art: "basket" as const, color: "#3D856E", allocated: 25000 },
  { name: "فواتير ومنزل", art: "calculator" as const, color: "#5482A6", allocated: 12000 },
  { name: "عناية وجمال", art: "lotion" as const, color: "#D46B84", allocated: 6000 },
  { name: "ادخار وأحلام", art: "savings" as const, color: "#8E69AE", allocated: 15000 },
  { name: "صدقة وعائلة", art: "grateful" as const, color: "#C48A3B", allocated: 5000 },
  { name: "طوارئ", art: "purse" as const, color: "#D97F62", allocated: 10000 },
];

function paperColor(color: string) {
  return { "--paper-ink": color } as React.CSSProperties;
}

function envelopeArt(name: string): StickerName {
  return ENVELOPE_PRESETS.find((p) => p.name === name.trim())?.art ?? "bow";
}

// The pocket stretches with the contents while the flap stays close to the seal.
function EnvelopeFolds({ art }: { art: StickerName }) {
  return (
    <span className={styles.folds} aria-hidden="true">
      <svg viewBox="0 0 300 180" preserveAspectRatio="none">
        <path d="M-2 182 136 64 Q150 52 164 64 L302 182Z" fill="var(--pocket)" stroke="currentColor" strokeOpacity=".35" />
        <path d="M5 177 136 68 Q150 56 164 68 L295 177" fill="none" stroke="white" strokeOpacity=".55" />
      </svg>
      <span className={styles.flap}>
        <svg viewBox="0 0 300 180" preserveAspectRatio="none">
          <path d="M-5 -5 H305 L305 0 163 103 Q150 113 137 103 L-5 0Z" fill="var(--flap)" stroke="currentColor" strokeOpacity=".45" />
          <path d="M-5 0 137 103 Q150 113 163 103 L305 0" fill="none" stroke="var(--flap)" strokeWidth="8" strokeLinecap="round" strokeDasharray="0.1 8" />
          <path d="M5 -3 137 92 Q150 102 163 92 L295 -3" fill="none" stroke="currentColor" strokeOpacity=".66" strokeWidth="2" strokeDasharray="6 6" strokeLinecap="round" />
        </svg>
        <span className={styles.seal}><Sticker name={art} /></span>
      </span>
    </span>
  );
}

export default function EnvelopesPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [monthKey, setMonthKey] = useState(() => toISODate(new Date(), profile.timezone).slice(0, 7));

  const [newOpen, setNewOpen] = useState(false);
  const [name, setName] = useState("");
  const [allocated, setAllocated] = useState("");
  const [color, setColor] = useState("#D46B84");
  const [notes, setNotes] = useState("");

  const [adjusting, setAdjusting] = useState<{ env: MoneyEnvelope; mode: "spend" | "fund" } | null>(null);
  const [adjAmount, setAdjAmount] = useState("");
  const [adjNote, setAdjNote] = useState("");
  const [alsoLogTx, setAlsoLogTx] = useState(true);

  const envelopes = useMemo(
    () =>
      data.envelopes
        .filter((e) => e.monthKey === monthKey)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [data.envelopes, monthKey]
  );

  const totals = useMemo(() => {
    const allocMinor = envelopes.reduce((s, e) => s + toMinorUnits(e.allocatedAmount, CURRENCY), 0);
    const spentMinor = envelopes.reduce((s, e) => s + toMinorUnits(e.spentAmount, CURRENCY), 0);
    const pct = allocMinor > 0 ? Math.min(100, Math.round((spentMinor / allocMinor) * 100)) : 0;
    return {
      allocated: fromMinorUnits(allocMinor, CURRENCY),
      spent: fromMinorUnits(spentMinor, CURRENCY),
      remaining: fromMinorUnits(allocMinor - spentMinor, CURRENCY),
      pct,
    };
  }, [envelopes]);

  async function addPreset(preset: (typeof ENVELOPE_PRESETS)[number]) {
    const exists = envelopes.some((e) => e.name === preset.name);
    if (exists) {
      notify(`ظرف «${preset.name}» موجود مسبقًا لهذا الشهر.`, "info");
      return;
    }
    const now = new Date().toISOString();
    await upsertItem("envelopes", {
      id: uid(),
      userId: profile.id,
      name: preset.name,
      monthKey,
      currency: CURRENCY,
      allocatedAmount: preset.allocated,
      spentAmount: 0,
      color: preset.color,
      notes: "",
      entries: [],
      createdAt: now,
      updatedAt: now,
    });
    triggerCelebration(preset.color);
    notify(`أُضيف ظرف «${preset.name}» (${formatDzd(preset.allocated)}).`);
  }

  async function createEnvelope(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(allocated);
    if (!name.trim() || !Number.isFinite(num) || num < 0) {
      notify("أدخلي اسم الظرف ومبلغًا صحيحًا بالدينار.", "warning");
      return;
    }
    const now = new Date().toISOString();
    await upsertItem("envelopes", {
      id: uid(),
      userId: profile.id,
      name: name.trim(),
      monthKey,
      currency: CURRENCY,
      allocatedAmount: fromMinorUnits(toMinorUnits(num, CURRENCY), CURRENCY),
      spentAmount: 0,
      color,
      notes: notes.trim(),
      entries: [],
      createdAt: now,
      updatedAt: now,
    });
    triggerCelebration(color);
    setName("");
    setAllocated("");
    setNotes("");
    setNewOpen(false);
    notify("تم إنشاء الظرف بنجاح.");
  }

  function openAdjustment(env: MoneyEnvelope, mode: "spend" | "fund") {
    setAdjusting({ env, mode });
    setAdjAmount("");
    setAdjNote("");
  }

  async function submitAdjustment(e: React.FormEvent) {
    e.preventDefault();
    if (!adjusting) return;
    const num = Number(adjAmount);
    if (!Number.isFinite(num) || num <= 0) {
      notify("أدخلي مبلغًا أكبر من صفر.", "warning");
      return;
    }
    const { env, mode } = adjusting;
    const deltaMinor = toMinorUnits(num, CURRENCY);
    const now = new Date().toISOString();
    const todayIso = toISODate(new Date(), profile.timezone);

    if (mode === "spend") {
      const nextSpent = fromMinorUnits(toMinorUnits(env.spentAmount, CURRENCY) + deltaMinor, CURRENCY);
      const entry = {
        id: uid(),
        kind: "spend" as const,
        amount: fromMinorUnits(deltaMinor, CURRENCY),
        date: todayIso,
        note: adjNote.trim() || undefined,
      };
      await upsertItem("envelopes", {
        ...env,
        currency: CURRENCY,
        spentAmount: nextSpent,
        entries: [...(env.entries || []), entry],
        updatedAt: now,
      });
      if (alsoLogTx) {
        await upsertItem("transactions", {
          id: uid(),
          userId: profile.id,
          kind: "expense",
          amount: fromMinorUnits(deltaMinor, CURRENCY),
          currency: CURRENCY,
          category: env.name,
          description: adjNote.trim() || `صرف من ظرف ${env.name}`,
          txDate: todayIso,
          paymentMethod: "cash",
          isRecurring: false,
          notes: adjNote.trim(),
          createdAt: now,
          updatedAt: now,
        });
      }
      notify(`تم صرف ${formatDzd(num)} من ظرف «${env.name}».`);
    } else {
      const nextAlloc = fromMinorUnits(toMinorUnits(env.allocatedAmount, CURRENCY) + deltaMinor, CURRENCY);
      const entry = {
        id: uid(),
        kind: "topup" as const,
        amount: fromMinorUnits(deltaMinor, CURRENCY),
        date: todayIso,
        note: adjNote.trim() || undefined,
      };
      await upsertItem("envelopes", {
        ...env,
        currency: CURRENCY,
        allocatedAmount: nextAlloc,
        entries: [...(env.entries || []), entry],
        updatedAt: now,
      });
      triggerCelebration(env.color);
      notify(`تمت تعبئة ظرف «${env.name}» بـ ${formatDzd(num)}.`);
    }

    setAdjusting(null);
    setAdjAmount("");
    setAdjNote("");
  }

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="أظرف المصروف"
        backHref="/finance"
        action={
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            aria-label="ظرف جديد"
            className="h-9 w-9 flex items-center justify-center rounded-full bg-primary text-primary-text shadow-sm cursor-pointer active:scale-90 transition-transform"
          >
            <Plus className="h-4 w-4" />
          </button>
        }
      />

      <section className="envelope-summary">
        <div className="spread">
          <div><span>المتبقّي في أظرفك</span><strong>{formatDzd(totals.remaining)}</strong></div>
          <input type="month" value={monthKey} onChange={e=>setMonthKey(e.target.value)} aria-label="الشهر"/>
        </div>
        <ProgressBar value={totals.pct} label="نسبة المصروف" />
        <div className="spread">
          <span>المخصّص {formatDzd(totals.allocated)}</span>
          <span>المصروف {formatDzd(totals.spent)}</span>
        </div>
      </section>

      {envelopes.length > 0 && (
        <section>
          <SectionHeader title="أظرف الشهر" />
          <div className={styles.cards}>
            {envelopes.map((env) => {
              const allocMinor = toMinorUnits(env.allocatedAmount, CURRENCY);
              const spentMinor = toMinorUnits(env.spentAmount, CURRENCY);
              const remaining = fromMinorUnits(allocMinor - spentMinor, CURRENCY);
              const over = remaining < 0;
              const pct = over ? 100 : allocMinor ? Math.round((spentMinor / allocMinor) * 100) : 0;
              const recent = (env.entries || []).slice(-2).reverse();

              return (
                <article key={env.id} className={styles.card} style={paperColor(env.color)}>
                  <EnvelopeFolds art={envelopeArt(env.name)} />
                  <div className={styles.label}>
                    <div className={styles.balance}>
                      <h3>{env.name}</h3>
                      <div className={over ? "text-danger" : undefined}>
                        <small>{over ? "تجاوزتِ الميزانية بـ" : "المتبقّي"}</small>
                        <strong>{formatDzd(Math.abs(remaining))}</strong>
                      </div>
                    </div>
                    <ProgressBar
                      value={pct}
                      color={over ? "var(--danger)" : env.color}
                      label={`نسبة المصروف من ظرف ${env.name}`}
                    />
                    <div className={styles.amounts}>
                      <span>المخصّص <b>{formatDzd(env.allocatedAmount)}</b></span>
                      <span>المصروف <b>{formatDzd(env.spentAmount)}</b></span>
                    </div>
                    {recent.length > 0 && (
                      <ul className={styles.recent} aria-label="آخر العمليات">
                        {recent.map((r) => (
                          <li key={r.id}>
                            <span className="truncate">{r.note || (r.kind === "spend" ? "صرف" : "تعبئة")}</span>
                            <span className={r.kind === "spend" ? "text-danger" : "text-success"}>
                              <bdi dir="ltr">{r.kind === "spend" ? "−" : "+"}{formatDzd(r.amount)}</bdi>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className={styles.actions}>
                    <button type="button" onClick={() => openAdjustment(env, "spend")}>
                      <ArrowUpRight size={16} className="text-danger" /> صرف
                    </button>
                    <button type="button" onClick={() => openAdjustment(env, "fund")}>
                      <ArrowDownLeft size={16} className="text-success" /> تعبئة
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem("envelopes", env.id, true)}
                      aria-label={`حذف ظرف ${env.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <SectionHeader title="أضيفي ظرفًا جاهزًا" />
        <div className={styles.presets}>
          {ENVELOPE_PRESETS.map((preset) => {
            const added = envelopes.some((e) => e.name === preset.name);
            return (
              <button
                key={preset.name}
                type="button"
                style={paperColor(preset.color)}
                onClick={() => addPreset(preset)}
                disabled={added}
              >
                <span className={styles.mini}>
                  <EnvelopeFolds art={preset.art} />
                  <span className={styles.mark} aria-hidden="true">
                    {added ? <Check size={16} /> : <Plus size={16} />}
                  </span>
                </span>
                <strong>{preset.name}</strong>
                <small>{added ? "تمّت الإضافة" : formatDzd(preset.allocated)}</small>
              </button>
            );
          })}
        </div>
      </section>

      <div className="text-center">
        <Button size="sm" onClick={() => setNewOpen(true)}>
          <Plus className="h-4 w-4" /> إنشاء ظرف جديد
        </Button>
      </div>

      {/* Create Envelope Sheet */}
      <BottomSheet open={newOpen} onClose={() => setNewOpen(false)} title="ظرف مالي جديد">
        <form onSubmit={createEnvelope} className="space-y-4">
          <Field label="اسم الظرف">
            <Input
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: مقاضي، عناية، هدايا، فواتير…"
            />
          </Field>
          <Field label="المبلغ المخصّص (دج)">
            <Input
              required
              type="number"
              step="1"
              min="0"
              inputMode="numeric"
              value={allocated}
              onChange={(e) => setAllocated(e.target.value)}
              placeholder="مثال: 10000"
            />
          </Field>
          <fieldset className={styles.palette}>
            <legend>لون الظرف</legend>
            <div>
              <span className={styles.mini} style={paperColor(color)}>
                <EnvelopeFolds art={envelopeArt(name)} />
              </span>
              <div className={styles.swatches}>
                {PASTEL_PALETTES.map((p) => (
                  <button
                    key={p.color}
                    type="button"
                    aria-pressed={color === p.color}
                    onClick={() => setColor(p.color)}
                    style={paperColor(p.color)}
                  >
                    {color === p.color ? <Check size={14} /> : <span />}
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </fieldset>
          <Field label="ملاحظة (اختياري)">
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="تفاصيل صغيرة للظرف…" />
          </Field>
          <Button type="submit" className="w-full">
            إنشاء الظرف
          </Button>
        </form>
      </BottomSheet>

      {/* Spend / Fund Sheet */}
      <BottomSheet
        open={Boolean(adjusting)}
        onClose={() => setAdjusting(null)}
        title={adjusting?.mode === "spend" ? `صرف من «${adjusting.env.name}»` : `تعبئة «${adjusting?.env.name || ""}»`}
      >
        <form onSubmit={submitAdjustment} className="space-y-4">
          <Field label="المبلغ (دج)">
            <Input
              required
              autoFocus
              type="number"
              step="1"
              min="1"
              inputMode="numeric"
              value={adjAmount}
              onChange={(e) => setAdjAmount(e.target.value)}
              placeholder="مثال: 1500"
            />
          </Field>
          <Field label="الوصف (اختياري)">
            <Input value={adjNote} onChange={(e) => setAdjNote(e.target.value)} placeholder="مثال: مقاضي، قهوة، عناية…" />
          </Field>
          {adjusting?.mode === "spend" ? (
            <label className="flex items-center gap-2 text-xs text-ink">
              <input type="checkbox" checked={alsoLogTx} onChange={(e) => setAlsoLogTx(e.target.checked)} />
              <span>تسجيله أيضًا في سجل المعاملات</span>
            </label>
          ) : null}
          <Button
            type="submit"
            className="w-full"
          >
            تأكيد العملية
          </Button>
        </form>
      </BottomSheet>
    </div>
  );
}
