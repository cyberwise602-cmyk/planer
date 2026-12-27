"use client";
import { useLabel } from "@/i18n/labels";
import React, { useState } from "react";
import { ImagePlus, Palette, Pencil, Trash2, Undo2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { uid } from "@/lib/utils";
import { BottomSheet, Button, Input, Select } from "@/components/ui/Primitives";
import { diaryImage, stationery } from "@/components/ui/DiaryArt";
import type { FolioPage, Scrap } from "@/types/models";

export function useFolio(id: string) {
  const { data, profile, upsertItem } = useApp();
  const page: FolioPage = data.folioPages.find((p) => p.id === id) ?? {
    id,
    userId: profile.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  return [page, (patch: Partial<FolioPage>) => upsertItem("folioPages", { ...page, ...patch })] as const;
}

export function PhotoButton({ onPhoto }: { onPhoto: (src: string) => void }) {
  const tr = useLabel();
  const { notify } = useApp();
  return (
    <label className="index-link cursor-pointer">
      <ImagePlus size={18} />
      {tr("صورة")}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          try {
            const img = await createImageBitmap(f);
            const ratio = Math.min(1, 900 / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * ratio);
            canvas.height = Math.round(img.height * ratio);
            canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
            img.close();
            onPhoto(canvas.toDataURL("image/webp", 0.82));
          } catch {
            notify("تعذّر فتح الصورة", "warning");
          }
        }}
      />
    </label>
  );
}

export function Paper({
  page,
  children,
  active,
}: {
  page: FolioPage;
  children?: React.ReactNode;
  active?: string;
}) {
  return (
    <div className="art-paper" data-paper={page.paper ?? "dots"}>
      {page.scraps?.map((item) =>
        item.kind === "ink" ? (
          <svg key={item.id} viewBox="0 0 400 300" className="ink-stroke">
            <polyline
              fill="none"
              points={item.points}
              stroke={item.value}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={item.size}
            />
          </svg>
        ) : (
          <div
            key={item.id}
            data-piece={item.id}
            data-selected={item.id === active || undefined}
            className={"cutout " + item.kind}
            style={{
              left: item.x + "%",
              top: item.y + "%",
              width: item.size + "%",
              rotate: item.angle + "deg",
            }}
          >
            {item.kind === "note" ? (
              item.value
            ) : item.kind === "tape" ? null : (
              <img alt="" draggable={false} src={item.kind === "photo" ? item.value : diaryImage(item.value)} />
            )}
          </div>
        ),
      )}
      {children}
    </div>
  );
}

function Studio({
  page,
  save,
  close,
}: {
  page: FolioPage;
  save: (patch: Partial<FolioPage>) => Promise<void>;
  close: () => void;
}) {
  const tr = useLabel();
  const [pieces, set] = useState(page.scraps ?? []);
  const [paper, choose] = useState(page.paper ?? "dots");
  const [active, select] = useState("");
  const [pen, draw] = useState(false);
  const [color, ink] = useState("#af4267");
  const [note, write] = useState("");
  const [history, remember] = useState<Scrap[][]>([]);
  const drag = React.useRef<{ id: string; x: number; y: number } | null>(null);
  const selected = pieces.find((i) => i.id === active);
  function snapshot() {
    remember((h) => [...h.slice(-19), pieces]);
  }
  function change(id: string, patch: Partial<Scrap>) {
    set((items) => items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }
  function add(kind: Scrap["kind"], value: string, points?: string) {
    const id = uid();
    snapshot();
    set((items) => [
      ...items,
      {
        id,
        kind,
        value,
        x: 50,
        y: 50,
        size: kind === "ink" ? 2.8 : kind === "sticker" ? 22 : 36,
        angle: kind === "note" ? -4 : 0,
        points,
      },
    ]);
    select(id);
    draw(kind === "ink");
    return id;
  }
  function point(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * 100) / r.width, y: ((e.clientY - r.top) * 100) / r.height };
  }
  return (
    <div className="space-y-3">
      <div className="spread">
        <Select
          aria-label={tr("الورق")}
          className="w-auto"
          value={paper}
          onChange={(e) => choose(e.target.value as typeof paper)}
        >
          <option value="dots">{tr("منقّط")}</option>
          <option value="lined">{tr("مسطّر")}</option>
          <option value="grid">{tr("مربّعات")}</option>
          <option value="plain">{tr("سادة")}</option>
        </Select>
        <button
          className="index-link"
          disabled={!history.length}
          onClick={() => {
            set(history.at(-1) ?? []);
            remember(history.slice(0, -1));
            select("");
          }}
        >
          <Undo2 size={18} />
          {tr("تراجع")}
        </button>
        <Button
          size="sm"
          onClick={async () => {
            await save({ paper, scraps: pieces });
            close();
          }}
        >
          حفظ
        </Button>
      </div>
      <div
        className="drawing"
        data-pen={pen}
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          const { x, y } = point(e);
          const target = (e.target as HTMLElement).closest<HTMLElement>("[data-piece]");
          const item = pieces.find((i) => i.id === target?.dataset.piece);
          e.currentTarget.setPointerCapture(e.pointerId);
          if (pen) drag.current = { id: add("ink", color, x * 4 + "," + y * 3), x, y };
          else if (item) {
            snapshot();
            select(item.id);
            drag.current = { id: item.id, x: x - item.x, y: y - item.y };
          } else select("");
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !e.isPrimary) return;
          const { x, y } = point(e);
          if (pen)
            set((items) =>
              items.map((i) =>
                i.id === d.id
                  ? { ...i, points: i.points + " " + (x * 4).toFixed(1) + "," + (y * 3).toFixed(1) }
                  : i,
              ),
            );
          else change(d.id, { x: Math.max(3, Math.min(97, x - d.x)), y: Math.max(3, Math.min(97, y - d.y)) });
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <Paper active={active} page={{ ...page, paper, scraps: pieces }} />
      </div>
      <div className="spread flex-wrap">
        <Button
          size="sm"
          variant={pen ? "primary" : "secondary"}
          onClick={() => {
            draw(!pen);
            select("");
          }}
        >
          <Pencil size={16} />
          {pen ? tr("إنهاء الرسم") : tr("قلم")}
        </Button>
        <input type="color" aria-label={tr("لون الحبر")} value={color} onChange={(e) => ink(e.target.value)} />
        <PhotoButton onPhoto={(src) => add("photo", src)} />
        <button className="index-link" onClick={() => add("tape", "")}>
          {tr("شريط لاصق")}
        </button>
      </div>
      {selected && !pen && (
        <div
          className="flex items-center gap-3 text-xs"
          onPointerDownCapture={(e) => {
            if ((e.target as HTMLInputElement).type === "range") snapshot();
          }}
        >
          <label className="flex-1">
            {tr("الحجم")}
            <InputRange min={10} max={80} value={selected.size} change={(size) => change(active, { size })} />
          </label>
          <label className="flex-1">
            {tr("الدوران")}
            <InputRange
              min={-180}
              max={180}
              value={selected.angle}
              change={(angle) => change(active, { angle })}
            />
          </label>
          <button
            className="touch-target text-danger"
            aria-label={tr("حذف القطعة")}
            onClick={() => {
              snapshot();
              set(pieces.filter((i) => i.id !== active));
            }}
          >
            <Trash2 size={18} />
          </button>
        </div>
      )}
      <div className="flex gap-2">
        <Input
          placeholder={tr("ملاحظة لاصقة")}
          maxLength={65}
          value={note}
          onChange={(e) => write(e.target.value)}
        />
        <Button
          variant="secondary"
          disabled={!note.trim()}
          onClick={() => {
            add("note", note);
            write("");
          }}
        >
          {tr("إلصاق")}
        </Button>
      </div>
      <div className="stamp-tray">
        {Object.entries(stationery).map(([key, label]) => (
          <button key={key} onClick={() => add("sticker", key)}>
            <img draggable={false} alt={label} src={diaryImage(key)} />
          </button>
        ))}
      </div>
    </div>
  );
}

function InputRange({
  value,
  min,
  max,
  change,
}: {
  value: number;
  min: number;
  max: number;
  change: (v: number) => void;
}) {
  return (
    <input
      className="block w-full"
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => change(Number(e.target.value))}
    />
  );
}

export function Decoration({ id }: { id: string }) {
  const tr = useLabel();
  const [page, save] = useFolio(id);
  const [open, set] = useState(false);
  return (
    <section className="space-y-2">
      <button className="index-link no-print" onClick={() => set(true)}>
        <Palette size={17} />
        {tr("زيّني الصفحة")}
      </button>
      {(page.paper || page.scraps?.length) && <Paper page={page} />}
      <BottomSheet open={open} onClose={() => set(false)} title="مرسمي الصغير" sticker="ink">
        <Studio page={page} save={save} close={() => set(false)} />
      </BottomSheet>
    </section>
  );
}
