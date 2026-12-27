"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, Edit3, Eye, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, EmptyState, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/Primitives";
import Link from "next/link";
import { boardStickers } from "@/components/ui/StickerLibrary";
import { LIFE_AREAS } from "@/lib/constants";
import { uid } from "@/lib/utils";
import type { VisionBoard, VisionBoardItem } from "@/types/models";

const SCRAPBOOK_PAPERS = ["#FFFDF9", "#F5E7C8", "#E8EFEA", "#F6ECEE", "#F2ECF5", "#E9F0F5"];

/**
 * Editorial Scrapbook Vision Board — masking tape strips, polaroid photo frames,
 * tilted stationery compositions, and separate View vs Edit modes.
 */
export default function VisionBoardPage() {
  const { profile, data, upsertItem, notify } = useApp();
  const [editing, setEditing] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [content, setContent] = useState("");
  const [itemType, setItemType] = useState<VisionBoardItem["itemType"]>("quote");
  const [category, setCategory] = useState("personal_development");
  const [color, setColor] = useState(SCRAPBOOK_PAPERS[1]);
  const [imageUrl, setImageUrl] = useState("");

  const board: VisionBoard = data.visionBoards[0] ?? {
    id: `vision-${profile.activeYear || 2027}`,
    userId: profile.id,
    title: `لوحة رؤيتي ${profile.activeYear || 2027}`,
    year: profile.activeYear || 2027,
    layoutMode: "grid",
    background: "#F0ECE2",
    items: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  async function saveBoard(patch: Partial<VisionBoard>) {
    await upsertItem("visionBoards", { ...board, ...patch, updatedAt: new Date().toISOString() });
  }

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    const body = itemType === "image" ? imageUrl.trim() : content.trim();
    if (!body) return;
    await saveBoard({
      items: [
        ...board.items,
        {
          id: uid(),
          itemType,
          category,
          content: body,
          color,
          x: 0,
          y: 0,
          width: 220,
          height: 140,
          zIndex: board.items.length + 1,
          rotation: ((board.items.length % 5) - 2) * 1.1,
        },
      ],
    });
    setContent("");
    setImageUrl("");
    setSheetOpen(false);
    notify("أُضيفت قطعة جديدة إلى لوحتك.");
  }

  function moveItem(id: string, delta: -1 | 1) {
    const list = [...board.items];
    const idx = list.findIndex((i) => i.id === id);
    const nextIdx = idx + delta;
    if (idx < 0 || nextIdx < 0 || nextIdx >= list.length) return;
    [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
    saveBoard({ items: list });
  }

  return (
    <div className="space-y-5 pb-4">
      <PageHeader
        title={`لوحة رؤيتي`}
        subtitle="صور وأمنيات تهمّك"
        action={
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-label={editing ? "وضع العرض" : "وضع التعديل"}
              className={`h-9 px-3 flex items-center gap-1 rounded-full text-xs font-medium cursor-pointer border ${
                editing ? "bg-primary text-primary-text border-primary" : "bg-surface text-ink border-ink/10"
              }`}
            >
              {editing ? <><Eye className="h-3.5 w-3.5" />عرض</> : <><Edit3 className="h-3.5 w-3.5" />تعديل</>}
            </button>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-label="إضافة عنصر"
              className="h-9 w-9 flex items-center justify-center rounded-full bg-primary text-primary-text cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        }
      />

      <Link className="index-link" href="/stickers">اختاري ملصقًا للوحة ←</Link>
      {board.items.length === 0 ? (
        <EmptyState
          variant="leaf"
          title="ابدئي لوحة رؤيتك"
          description="أضيفي صورة أو ملصقًا أو اكتبي أمنية."
          action={<Button size="sm" onClick={() => setSheetOpen(true)}>إضافة أول قطعة</Button>}
        />
      ) : (
        <div
          className="paper-dotted rounded-3xl p-4 pt-6 space-y-5 border border-ink/8"
          style={{ backgroundColor: "var(--surface-alt)" }}
        >
          <div className="grid grid-cols-2 gap-4 items-start">
            {board.items.map((item, idx) => {
              const sticker = item.itemType === "sticker" ? boardStickers.find(s => s.id === item.content) : undefined;
              const tilt = item.rotation ?? ((idx % 3) - 1) * 1.4;
              const isWide = item.itemType === "quote" && idx % 3 === 0;
              return (
                <div
                  key={item.id}
                  className={sticker ? "board-sticker" : `washi-tape rounded-md p-3 shadow-md border border-black/6 ${isWide ? "col-span-2 p-5" : ""}`}
                  style={{
                    backgroundColor: item.itemType === "image" ? "#FFFDF9" : item.color,
                    transform: `rotate(${editing ? 0 : tilt}deg)`,
                  }}
                >
                  {sticker ? (
                    <div role="img" aria-label={sticker.label}>{sticker.art}</div>
                  ) : item.itemType === "image" ? (
                    <div className="space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.content} alt={item.category} className="w-full h-36 object-cover rounded-sm" />
                      <p className="font-editorial text-center text-xs text-muted">
                        {LIFE_AREAS.find((a) => a.key === item.category)?.ar || item.category}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p
                        className={`font-editorial text-[#1F2421] leading-relaxed whitespace-pre-wrap ${
                          isWide ? "text-[22px] text-center font-bold" : "text-[16px] font-bold"
                        }`}
                      >
                        {item.content}
                      </p>
                      <p className="text-[10px] text-[#1F2421]/55">
                        {LIFE_AREAS.find((a) => a.key === item.category)?.ar || item.category}
                      </p>
                    </div>
                  )}

                  {editing ? (
                    <div className="mt-2 pt-2 border-t border-black/10 flex items-center justify-between">
                      <div className="flex gap-1">
                        <button type="button" onClick={() => moveItem(item.id, -1)} className="p-1 text-[#1F2421] cursor-pointer"><ArrowUp className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => moveItem(item.id, 1)} className="p-1 text-[#1F2421] cursor-pointer"><ArrowDown className="h-3.5 w-3.5" /></button>
                      </div>
                      <button type="button" onClick={() => saveBoard({ items: board.items.filter((x) => x.id !== item.id) })} className="p-1 text-danger cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="قطعة جديدة للوحة">
        <form onSubmit={addItem} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2">
            <Field label="النوع">
              <Select value={itemType} onChange={(e) => setItemType(e.target.value as VisionBoardItem["itemType"])}>
                <option value="quote">اقتباس / نية</option>
                <option value="goal">بطاقة هدف</option>
                <option value="text">ملاحظة</option>
                <option value="image">صورة (Polaroid)</option>
              </Select>
            </Field>
            <Field label="المجال">
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {LIFE_AREAS.map((a) => <option key={a.key} value={a.key}>{a.ar}</option>)}
              </Select>
            </Field>
          </div>
          {itemType !== "image" ? (
            <div className="flex gap-2">
              {SCRAPBOOK_PAPERS.map((c) => (
                <button key={c} type="button" onClick={() => setColor(c)} className={`h-8 w-8 rounded-full border-2 cursor-pointer ${color === c ? "border-ink" : "border-ink/15"}`} style={{ backgroundColor: c }} />
              ))}
            </div>
          ) : null}
          {itemType === "image" ? (
            <div className="space-y-2">
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => { if (typeof reader.result === "string") setImageUrl(reader.result); };
                  reader.readAsDataURL(file);
                }}
              />
              <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="أو رابط https..." />
            </div>
          ) : (
            <Textarea required value={content} onChange={(e) => setContent(e.target.value)} placeholder="اكتب جملة تلهمك طوال 2027..." />
          )}
          <Button type="submit" className="w-full">تثبيت على اللوحة</Button>
        </form>
      </BottomSheet>
    </div>
  );
}
