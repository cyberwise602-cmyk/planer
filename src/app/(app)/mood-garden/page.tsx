"use client";

import React, { useMemo, useState } from "react";
import { Cat, Download } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, Field, PageHeader, Select, Tabs, Textarea } from "@/components/ui/Primitives";
import { Sticker, diaryImage } from "@/components/ui/DiaryArt";
import { MOOD_OPTIONS } from "@/lib/constants";
import { formatDateLocalized, formatMonthName, getDatesInYear, toISODate } from "@/lib/domain/dates";
import { downloadBlob } from "@/lib/utils";

export default function MoodGardenPage() {
  const { profile, data, upsertItem, notify } = useApp();
  const today = toISODate(new Date(), profile.timezone);
  const [year, setYear] = useState(profile.activeYear || 2027);
  const [view, setView] = useState<"month" | "year">("month");
  const [selectedMonth, setSelectedMonth] = useState(Number(today.slice(5, 7)));
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const [moodKey, setMoodKey] = useState("calm");
  const [note, setNote] = useState("");
  const [exporting, setExporting] = useState(false);

  React.useEffect(() => {
    const date = new URLSearchParams(window.location.search).get("date");
    if (date && /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(date)) {
      setYear(Number(date.slice(0, 4)));
      setSelectedMonth(Number(date.slice(5, 7)));
    }
  }, []);

  const allDates = useMemo(() => getDatesInYear(year), [year]);
  const entryMap = useMemo(() => new Map(data.moodEntries.map((m) => [m.entryDate, m])), [data.moodEntries]);
  const monthly = view === "month";
  const displayedDates = monthly ? allDates.filter((d) => Number(d.slice(5, 7)) === selectedMonth) : allDates;
  const recorded = allDates.filter((date) => entryMap.has(date)).length;
  const summary = `أيام تسجيل المزاج في ${year} · ${recorded} من ${allDates.length}`;

  function openDay(date: string) {
    const entry = entryMap.get(date);
    setMoodKey(entry?.moodKey ?? "calm");
    setNote(entry?.note ?? "");
    setEditingDate(date);
  }

  async function saveMood(e: React.FormEvent) {
    e.preventDefault();
    if (!editingDate) return;
    const existing = entryMap.get(editingDate);
    const mood = MOOD_OPTIONS.find((m) => m.key === moodKey);
    if (!mood) return;
    const now = new Date().toISOString();
    await upsertItem("moodEntries", {
      ...existing,
      id: existing?.id ?? `mood-${editingDate}`,
      userId: profile.id,
      entryDate: editingDate,
      moodKey: mood.key,
      moodLabel: mood.ar,
      color: mood.color,
      note: note.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    setYear(Number(editingDate.slice(0, 4)));
    setSelectedMonth(Number(editingDate.slice(5, 7)));
    setJustSaved(editingDate);
    setEditingDate(null);
    notify("حُفظ مزاجك في حديقة المزاج.");
    setTimeout(() => setJustSaved(null), 600);
  }

  async function exportGardenPNG() {
    setExporting(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      const keys = new Set(allDates.map((date) => entryMap.get(date)?.moodKey));
      const cats = new Map<string, HTMLImageElement>();
      await Promise.all(MOOD_OPTIONS.filter((m) => keys.has(m.key)).map(async (m) => {
        const img = new Image();
        img.src = diaryImage(m.key);
        await img.decode();
        cats.set(m.key, img);
      }));
      await document.fonts.ready;

      const theme = getComputedStyle(document.documentElement);
      const color = (name: string) => theme.getPropertyValue(name).trim();
      ctx.fillStyle = color("--bg");
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.textAlign = "center";
      ctx.direction = "rtl";
      ctx.fillStyle = color("--text");
      ctx.font = 'bold 52px "Noto Naskh Arabic", serif';
      ctx.fillText("حديقة المزاج", 540, 70);
      ctx.font = '24px "Cairo", sans-serif';
      ctx.fillStyle = color("--muted");
      ctx.fillText(summary, 540, 113);

      // Each month has seven columns, starting on the right with the first day.
      for (let i = 0; i < 12; i++) {
        const x = 35 + (2 - i % 3) * 342;
        const y = 150 + Math.floor(i / 3) * 296;
        ctx.fillStyle = color("--surface");
        ctx.beginPath();
        ctx.roundRect(x, y, 326, 278, 22);
        ctx.fill();
        ctx.fillStyle = color("--primary");
        ctx.font = 'bold 25px "Cairo", sans-serif';
        ctx.fillText(formatMonthName(i + 1, "ar"), x + 163, y + 37);
      }

      for (const date of allDates) {
        const month = Number(date.slice(5, 7)) - 1;
        const day = Number(date.slice(8)) - 1;
        const x = 35 + (2 - month % 3) * 342 + 163 + (3 - day % 7) * 43;
        const y = 150 + Math.floor(month / 3) * 296 + 70 + Math.floor(day / 7) * 43;
        const entry = entryMap.get(date);
        const img = entry && cats.get(entry.moodKey);
        if (img) {
          const scale = 39 / Math.max(img.naturalWidth, img.naturalHeight);
          const w = img.naturalWidth * scale;
          const h = img.naturalHeight * scale;
          ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
        } else {
          ctx.fillStyle = color("--muted");
          ctx.font = '15px "Cairo", sans-serif';
          ctx.fillText(String(day + 1), x, y + 5);
        }
      }

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("PNG unavailable");
      downloadBlob(blob, `my-${year}-mood-garden.png`, "image/png");
      notify("تم حفظ لوحة حديقة المزاج.");
    } catch {
      notify("تعذّر حفظ اللوحة. حاولي مرة أخرى.", "error");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-5 pb-4">
      <PageHeader
        title="حديقة المزاج"
        subtitle={summary}
        action={
          <button
            type="button"
            onClick={exportGardenPNG}
            disabled={exporting}
            aria-busy={exporting}
            aria-label="تصدير اللوحة"
            className="size-11 flex items-center justify-center rounded-full bg-surface border border-line text-primary disabled:opacity-50"
          >
            <Download size={19} />
          </button>
        }
      />

      <div className="flex flex-wrap justify-center gap-y-3 text-xs font-semibold">
        {MOOD_OPTIONS.map((m) => (
          <div key={m.key} className="flex w-1/5 flex-col items-center gap-1 sm:w-1/9">
            <Sticker name={m.key} className="size-11 sm:size-12" />
            <span>{m[profile.preferredLanguage]}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2">
        <Tabs
          items={[
            { key: "month", label: "الشهر" },
            { key: "year", label: "السنة" },
          ]}
          active={view}
          onChange={(k) => setView(k as "month" | "year")}
        />
        {monthly ? (
          <Select aria-label="الشهر" value={String(selectedMonth)} onChange={(e) => setSelectedMonth(Number(e.target.value))} className="w-auto">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>{formatMonthName(m, profile.preferredLanguage)}</option>
            ))}
          </Select>
        ) : (
          <Select aria-label="السنة" value={String(year)} onChange={(e) => setYear(Number(e.target.value))} className="w-auto">
            {[2026, 2027, 2028, 2029, 2030].map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        )}
      </div>

      <section className="rounded-3xl paper-surface px-3 py-5 border border-line">
        <h2 className="font-editorial text-center text-xl font-bold mb-4">
          {monthly && formatMonthName(selectedMonth, profile.preferredLanguage)} {year}
        </h2>
        <div className={monthly ? "grid grid-cols-5 gap-y-3 gap-x-1" : "grid grid-cols-[repeat(auto-fit,minmax(34px,1fr))] gap-y-1"}>
          {displayedDates.map((iso) => {
            const entry = entryMap.get(iso);
            const mood = MOOD_OPTIONS.find((m) => m.key === entry?.moodKey);
            const label = `${iso} · ${mood?.[profile.preferredLanguage] || entry?.moodLabel || "لم يُسجّل المزاج"}`;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => openDay(iso)}
                aria-label={label}
                title={label}
                aria-current={iso === today ? "date" : undefined}
                className={`flex flex-col items-center justify-center min-h-9 rounded-2xl hover:bg-surface-alt aria-[current=date]:bg-surface-alt ${justSaved === iso ? "animate-bloom" : ""}`}
              >
                {mood ? (
                  <Sticker name={mood.key} className={monthly ? "size-11 sm:size-14" : "size-8"} />
                ) : monthly ? (
                  <span className="size-11 sm:size-14 grid place-items-center rounded-full border border-dashed border-line text-muted/50">
                    <Cat size={21} strokeWidth={1.5} aria-hidden />
                  </span>
                ) : (
                  <span className="size-2 rounded-full bg-ink/15" />
                )}
                {monthly && <span className="text-xs text-muted tabular-nums mt-1">{Number(iso.slice(8))}</span>}
              </button>
            );
          })}
        </div>
      </section>

      <div className="flex justify-center">
        <Button onClick={() => openDay(today)}>
          {entryMap.has(today) ? "تعديل مزاج اليوم" : "تسجيل مزاج اليوم"}
        </Button>
      </div>

      <BottomSheet open={Boolean(editingDate)} onClose={() => setEditingDate(null)}
        title={editingDate ? formatDateLocalized(editingDate, "ar", { day: "numeric", month: "long", year: "numeric" }) : ""}>
        <form onSubmit={saveMood} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.key}
                type="button"
                aria-pressed={moodKey === m.key}
                onClick={() => setMoodKey(m.key)}
                className="flex flex-col items-center gap-1 rounded-2xl p-2.5 text-xs font-medium bg-surface text-muted aria-pressed:bg-surface-alt aria-pressed:text-primary aria-pressed:ring-2 aria-pressed:ring-primary"
              >
                <Sticker name={m.key} className="size-14" />
                <span>{m[profile.preferredLanguage]}</span>
              </button>
            ))}
          </div>
          <Field label="سطر يصف هذا اليوم (اختياري)">
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} className="min-h-[72px]" />
          </Field>
          <Button type="submit" className="w-full">حفظ المزاج</Button>
        </form>
      </BottomSheet>
    </div>
  );
}
