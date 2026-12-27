"use client";

import React, { useState } from "react";
import { Download, Heart, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Card, Field, Input, PageHeader } from "@/components/ui/Primitives";
import Link from "next/link";
import { stickerSets } from "@/components/ui/StickerLibrary";
import type { VisionBoardItem } from "@/types/models";
import { ORIGINAL_QUOTES } from "@/lib/constants";
import { downloadBlob, uid } from "@/lib/utils";

export default function StickersQuotesPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [newQuote, setNewQuote] = useState("");
  const loc = profile.preferredLanguage || "ar";

  async function placeSticker(id: string, label: string) {
    const board = data.visionBoards[0];
    const now = new Date().toISOString();
    const item: VisionBoardItem = {
      id: uid(), itemType: "sticker", category: label, content: id,
      color: "transparent", x: 20, y: 20, width: 130, height: 130,
      zIndex: (board?.items.length ?? 0) + 1, rotation: 0,
    };
    await upsertItem("visionBoards", board ? {
      ...board, items: [...board.items, item], updatedAt: now,
    } : {
      id: `vision-${profile.activeYear}`, userId: profile.id,
      title: `لوحة رؤيتي ${profile.activeYear}`, year: profile.activeYear,
      layoutMode: "grid", background: "#FCEEF2", items: [item],
      createdAt: now, updatedAt: now,
    });
    notify(`أُضيف ملصق «${label}» إلى لوحة الرؤية.`);
  }

  function exportQuoteCard(text: string) {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#F8F7F2";
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.strokeStyle = "#6F8B74";
    ctx.lineWidth = 10;
    ctx.strokeRect(56, 56, 968, 968);
    ctx.fillStyle = "#26352C";
    ctx.textAlign = "center";
    ctx.font = "bold 44px sans-serif";
    ctx.direction = loc === "ar" ? "rtl" : "ltr";

    const words = text.split(" ");
    const lines: string[] = [];
    let current = "";
    for (const w of words) {
      const test = current ? `${current} ${w}` : w;
      if (test.length > 28) {
        lines.push(current);
        current = w;
      } else current = test;
    }
    if (current) lines.push(current);

    lines.forEach((line, i) => {
      ctx.fillText(line, 540, 480 + (i - (lines.length - 1) / 2) * 70);
    });
    ctx.fillStyle = "#6F8B74";
    ctx.font = "600 28px sans-serif";
    ctx.fillText("MY 2027", 540, 920);
    canvas.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, "my2027-quote.png", "image/png");
        notify("تم حفظ بطاقة الاقتباس.");
      }
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader title="ملصقاتي" subtitle="اضغطي على ملصق لإضافته إلى لوحة رؤيتك."
        action={<Link href="/vision-board" className="index-link">لوحة رؤيتي ←</Link>} />
      {stickerSets.map(set => (
        <section key={set.id} className="sticker-set" data-set={set.id}>
          <h2 className="font-bold mb-3">{set.name}</h2>
          <div className="sticker-sheet">
            {set.items.map(item => (
              <button key={item.id} type="button" onClick={() => placeSticker(item.id, item.label)}>
                {item.art}
                {item.label}
              </button>
            ))}
          </div>
        </section>
      ))}

      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-ink">أضيفي اقتباسك الخاص</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newQuote.trim()) return;
            const now = new Date().toISOString();
            await upsertItem("userQuotes", { id: uid(), userId: profile.id, text: newQuote.trim(), category: "personal", isFavorite: true, createdAt: now, updatedAt: now });
            setNewQuote("");
            notify("تم حفظ اقتباسك.");
          }}
          className="flex gap-2"
        >
          <Field label="النص" className="flex-1"><Input value={newQuote} onChange={(e) => setNewQuote(e.target.value)} placeholder="عبارة تلهمك..." /></Field>
          <Button type="submit" className="self-end"><Plus className="h-4 w-4" /></Button>
        </form>
        {data.userQuotes.map((q) => (
          <div key={q.id} className="flex items-center justify-between gap-2 rounded-xl bg-bg p-3 text-sm">
            <span>“{q.text}”</span>
            <div className="flex gap-1 shrink-0">
              <Button size="icon" variant="ghost" aria-label="تصدير صورة" onClick={() => exportQuoteCard(q.text)}><Download className="h-4 w-4" /></Button>
              <button type="button" onClick={() => removeItem("userQuotes", q.id)} className="p-2 text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </Card>

      <div className="grid gap-3">
        {ORIGINAL_QUOTES.map((q) => {
          const text = loc === "ar" ? q.ar : loc === "fr" ? q.fr : q.en;
          return (
            <Card key={q.id} className="space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <Badge tone="neutral">{q.category}</Badge>
                <p className="text-sm font-medium text-ink leading-relaxed">“{text}”</p>
              </div>
              <div className="flex items-center justify-between text-xs text-muted">
                <span>اقتباس أصلي • MY 2027</span>
                <div className="flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => exportQuoteCard(text)}><Download className="h-3.5 w-3.5" />بطاقة</Button>
                  <Button size="sm" variant="ghost" onClick={async () => {
                    const now = new Date().toISOString();
                    await upsertItem("userQuotes", { id: uid(), userId: profile.id, text, category: q.category, isFavorite: true, createdAt: now, updatedAt: now });
                    notify("حُفظ في المفضلة.");
                  }}><Heart className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
