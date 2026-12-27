"use client";

import React, { useMemo, useState } from "react";
import { RotateCcw, Vibrate, Volume2, VolumeX, Plus } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, Field, Input, PageHeader, SectionHeader } from "@/components/ui/Primitives";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

interface DhikrPreset {
  key: string;
  label: string;
  target: number;
}

const PRESETS: DhikrPreset[] = [
  { key: "subhanallah", label: "سبحان الله", target: 33 },
  { key: "alhamdulillah", label: "الحمد لله", target: 33 },
  { key: "allahuakbar", label: "الله أكبر", target: 34 },
  { key: "istighfar", label: "أستغفر الله العظيم", target: 100 },
  { key: "tahlil", label: "لا إله إلا الله", target: 100 },
  { key: "salawat", label: "اللهم صلِّ وسلِّم على نبينا محمد", target: 100 },
];

export default function TasbihPage() {
  const { profile, data, upsertItem, notify } = useApp();
  const todayIso = toISODate(new Date(), profile.timezone);

  const [selectedKey, setSelectedKey] = useState<string>(PRESETS[0].key);
  const [customPresets, setCustomPresets] = useState<DhikrPreset[]>([]);
  const [hapticOn, setHapticOn] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [customLabel, setCustomLabel] = useState("");
  const [customTarget, setCustomTarget] = useState("33");
  const [pulse, setPulse] = useState(false);

  const allPresets = useMemo(() => [...PRESETS, ...customPresets], [customPresets]);
  const active = allPresets.find((p) => p.key === selectedKey) || PRESETS[0];

  const todayEntry = useMemo(
    () =>
      data.tasbihEntries.find(
        (e) => e.entryDate === todayIso && e.phrase === active.label
      ),
    [data.tasbihEntries, todayIso, active.label]
  );

  const count = todayEntry?.count || 0;
  const target = todayEntry?.target || active.target;
  const roundProgress = target > 0 ? Math.min(1, (count % target === 0 && count > 0 ? target : count % target) / target) : 0;
  const completedRounds = target > 0 ? Math.floor(count / target) : 0;

  const todayTotal = useMemo(
    () =>
      data.tasbihEntries
        .filter((e) => e.entryDate === todayIso)
        .reduce((sum, e) => sum + e.count, 0),
    [data.tasbihEntries, todayIso]
  );

  async function tapBead() {
    const next = count + 1;
    const hitRound = target > 0 && next % target === 0;
    if (hapticOn && typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(hitRound ? [28, 45, 28] : 14);
    }
    setPulse(true);
    setTimeout(() => setPulse(false), 140);

    const now = new Date().toISOString();
    await upsertItem("tasbihEntries", {
      id: todayEntry?.id || `tasbih-${todayIso}-${active.key}`,
      userId: profile.id,
      entryDate: todayIso,
      phrase: active.label,
      count: next,
      target,
      createdAt: todayEntry?.createdAt || now,
      updatedAt: now,
    });

    if (hitRound) {
      notify(`أتممت ${target} من «${active.label}» — تقبّل الله.`);
    }
  }

  async function resetCurrent() {
    if (!todayEntry || count === 0) return;
    await upsertItem("tasbihEntries", {
      ...todayEntry,
      count: 0,
      updatedAt: new Date().toISOString(),
    });
    notify("أُعيد العداد إلى الصفر.");
  }

  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - roundProgress);

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="المسبحة الرقمية"
        subtitle="ذكر هادئ بلمسة لطيفة وحفظ تلقائي."
        action={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            aria-label="إضافة ذكر مخصص"
            className="h-9 w-9 flex items-center justify-center rounded-full bg-primary text-primary-text cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        }
      />

      {/* Phrase selector */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {allPresets.map((p) => {
          const isCurrent = p.key === active.key;
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => setSelectedKey(p.key)}
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isCurrent
                  ? "bg-primary text-primary-text"
                  : "bg-surface border border-line text-ink hover:border-primary/40"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Main tactile counter */}
      <section className="flex flex-col items-center justify-center py-3 space-y-5">
        <div className="text-center space-y-1 px-4">
          <p className="font-editorial text-[26px] font-bold text-primary leading-relaxed">
            {active.label}
          </p>
          <p className="text-xs text-muted">
            الهدف: {target} {completedRounds > 0 ? `· أتممت ${completedRounds} جولة` : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={tapBead}
          aria-label={`تسبيح ${active.label} — العدد الحالي ${count}`}
          className={`relative flex h-60 w-60 items-center justify-center rounded-full select-none cursor-pointer transition-transform duration-150 focus:outline-none ${
            pulse ? "scale-[0.96]" : "scale-100 active:scale-[0.96]"
          }`}
          style={{
            background: "radial-gradient(circle at 35% 30%, var(--surface), var(--surface-alt))",
            boxShadow: "var(--shadow-soft)",
          }}
        >
          <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 240 240">
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="var(--border)"
              strokeWidth="8"
            />
            <circle
              cx="120"
              cy="120"
              r={radius}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 180ms ease" }}
            />
          </svg>
          <div className="relative z-10 text-center space-y-1">
            <div className="font-editorial text-[56px] font-bold text-primary tabular-nums leading-none">
              {count}
            </div>
            <div className="text-[11px] font-medium text-primary/75">اضغط للتسبيح</div>
          </div>
        </button>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setHapticOn((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-xs font-medium text-ink cursor-pointer"
          >
            {hapticOn ? <Vibrate className="h-4 w-4 text-primary" /> : <VolumeX className="h-4 w-4 text-muted" />}
            <span>{hapticOn ? "الاهتزاز مفعّل" : "الاهتزاز صامت"}</span>
          </button>
          <button
            type="button"
            onClick={resetCurrent}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-xs font-medium text-muted hover:text-ink cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>تصفير</span>
          </button>
        </div>
      </section>

      {/* Quiet today's summary */}
      <section className="space-y-2.5">
        <SectionHeader title={`أذكار اليوم (${todayTotal})`} withDot />
        <div className="inset-group">
          {data.tasbihEntries.filter((e) => e.entryDate === todayIso && e.count > 0).length === 0 ? (
            <p className="px-4 py-3 text-xs text-muted">ابدأ بأول تسبيحة وسَتُحفظ بهدوء هنا.</p>
          ) : (
            data.tasbihEntries
              .filter((e) => e.entryDate === todayIso && e.count > 0)
              .map((entry) => (
                <div key={entry.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <span className="font-editorial text-ink">{entry.phrase}</span>
                  <span className="font-semibold text-primary tabular-nums">{entry.count}</span>
                </div>
              ))
          )}
        </div>
      </section>

      <BottomSheet open={addOpen} onClose={() => setAddOpen(false)} title="ذكر مخصص">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!customLabel.trim()) return;
            const key = `custom-${uid()}`;
            const targetNum = Math.max(1, Number(customTarget) || 33);
            setCustomPresets((prev) => [...prev, { key, label: customLabel.trim(), target: targetNum }]);
            setSelectedKey(key);
            setCustomLabel("");
            setCustomTarget("33");
            setAddOpen(false);
          }}
          className="space-y-4"
        >
          <Field label="الذكر">
            <Input
              required
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              placeholder="مثال: لا حول ولا قوة إلا بالله"
            />
          </Field>
          <Field label="العدد المستهدف في الجولة">
            <Input
              type="number"
              min="1"
              max="1000"
              value={customTarget}
              onChange={(e) => setCustomTarget(e.target.value)}
            />
          </Field>
          <Button type="submit" className="w-full">
            إضافة إلى المسبحة
          </Button>
        </form>
      </BottomSheet>
    </div>
  );
}
