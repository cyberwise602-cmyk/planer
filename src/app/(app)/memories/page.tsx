"use client";

import React, { useState } from "react";
import { Heart, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Field, Input, PageHeader, Textarea } from "@/components/ui/Primitives";
import { boardStickers } from "@/components/ui/StickerLibrary";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

function Decal({ id }: { id?: string }) {
  const sticker = boardStickers.find(item => item.id === id);
  return sticker ? <span className="memory-decal" role="img" aria-label={sticker.label}>{sticker.art}</span> : null;
}

export default function MemoriesPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(toISODate());
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState("");
  const [sticker, setSticker] = useState("");
  const [busy, setBusy] = useState(false);
  const hasMemories = data.memories.length > 0;

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setBusy(true);
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") setPhoto(reader.result); };
    reader.onerror = () => notify("تعذّرت قراءة الصورة، جرّبي صورة أخرى.");
    reader.onloadend = () => setBusy(false);
    reader.readAsDataURL(file);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !title.trim()) return;
    const now = new Date().toISOString();
    setBusy(true);
    try {
      await upsertItem("memories", {
        id: uid(), userId: profile.id, title: title.trim(), memoryDate: date,
        description: description.trim(), location: location.trim(), mood: "", tags: [],
        photos: photo ? [photo] : [], stickers: sticker ? [sticker] : [],
        background: "#FAF6EE", isFavorite: false, createdAt: now, updatedAt: now,
      });
      setTitle("");
      setLocation("");
      setDescription("");
      setPhoto("");
      setSticker("");
      setEditing(false);
      notify("تم حفظ الذكرى في ألبومك.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="album space-y-5">
      <PageHeader title="ألبوم ذكرياتي" subtitle="صورة أو حكاية صغيرة من يومك." />
      {hasMemories && (
        <Button variant={editing ? "outline" : "primary"} aria-expanded={editing} onClick={() => setEditing(!editing)}>
          {editing ? <><X size={16}/> إغلاق</> : <><Plus size={16}/> ذكرى جديدة</>}
        </Button>
      )}
      {(!hasMemories || editing) && (
        <form onSubmit={save} className="space-y-3">
          <div className="relative">
            <label className="memory-photo">
              <input className="sr-only" type="file" accept="image/*" disabled={busy} onChange={onFile} aria-label="اختيار صورة" />
              {photo ? <img src={photo} alt="معاينة الصورة" /> : <><ImagePlus size={24}/> أضيفي صورة</>}
              <Decal id={sticker} />
            </label>
            {photo && <button type="button" className="absolute top-2 end-2 p-2 bg-surface rounded-full" aria-label="إزالة الصورة" disabled={busy} onClick={() => setPhoto("")}><X size={18}/></button>}
          </div>
          <fieldset className="min-w-0">
            <legend className="text-sm font-semibold">زيّنيها بملصق</legend>
            <div className="memory-stickers">
              {boardStickers.map(item => (
                <button key={item.id} type="button" aria-label={item.label} aria-pressed={sticker === item.id}
                  onClick={() => setSticker(sticker === item.id ? "" : item.id)}>{item.art}</button>
              ))}
            </div>
          </fieldset>
          <Field label="عنوان الذكرى"><Input required value={title} onChange={e => setTitle(e.target.value)} /></Field>
          <div className="grid grid-cols-1 min-[370px]:grid-cols-2 gap-3">
            <Field label="التاريخ"><Input required type="date" value={date} onChange={e => setDate(e.target.value)} /></Field>
            <Field label="المكان (اختياري)"><Input value={location} onChange={e => setLocation(e.target.value)} /></Field>
          </div>
          <Field label="قصة الذكرى"><Textarea value={description} onChange={e => setDescription(e.target.value)} /></Field>
          <Button type="submit" className="w-full" disabled={busy}>حفظ الذكرى</Button>
        </form>
      )}
      <div className="grid gap-5 sm:grid-cols-2 items-start">
        {data.memories.map(m => (
          <article key={m.id} className="memory-print">
            {m.photos[0] && <div className="relative">
              <img src={m.photos[0]} alt={m.title} className="w-full max-h-96 object-cover rounded-lg" />
              <Decal id={m.stickers?.[0]} />
            </div>}
            <div className="flex items-start gap-2">
              {!m.photos[0] && <Decal id={m.stickers?.[0]} />}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold">{m.title}</h3>
                <div className="flex flex-wrap gap-1 mt-1">
                  <Badge>{m.memoryDate}</Badge>
                  {m.location && <Badge tone="accent">{m.location}</Badge>}
                </div>
              </div>
              <button type="button" aria-label="المفضّلة" aria-pressed={m.isFavorite} onClick={() => upsertItem("memories", { ...m, isFavorite: !m.isFavorite })} className="p-2 text-primary">
                <Heart size={18} className={m.isFavorite ? "fill-current" : ""} />
              </button>
              <button type="button" aria-label="حذف الذكرى" onClick={() => removeItem("memories", m.id, true)} className="p-2 text-muted hover:text-danger"><Trash2 size={18}/></button>
            </div>
            {m.description && <p className="text-sm whitespace-pre-wrap leading-relaxed">{m.description}</p>}
          </article>
        ))}
      </div>
    </div>
  );
}
