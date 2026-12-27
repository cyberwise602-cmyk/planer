"use client";

import React, { useState } from "react";
import { Plus, Shuffle, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, EmptyState, Field, Input, PageHeader, SectionHeader, Textarea } from "@/components/ui/Primitives";
import { IllustratedAchievementJar } from "@/components/ui/EditorialArt";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import type { Achievement } from "@/types/models";

const NOTE_TINTS = ["#F5E7C8", "#D9E7D7", "#F4D9DD", "#E2DCF0", "#D7E6EE"];

/**
 * Memorable Achievement Jar — cork-topped glass jar with origami notes that drop in
 * and open cleanly as stationery slips.
 */
export default function AchievementsPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [addOpen, setAddOpen] = useState(false);
  const [openedNote, setOpenedNote] = useState<Achievement | null>(null);
  const [justAdded, setJustAdded] = useState(false);
  const [title, setTitle] = useState("");
  const [reflection, setReflection] = useState("");

  async function addAchievement(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("achievements", {
      id: uid(),
      userId: profile.id,
      title: title.trim(),
      achievedOn: toISODate(),
      category: "personal",
      reflection: reflection.trim(),
      noteColor: NOTE_TINTS[data.achievements.length % NOTE_TINTS.length],
      createdAt: now,
      updatedAt: now,
    });
    setTitle("");
    setReflection("");
    setAddOpen(false);
    setJustAdded(true);
    notify("طُوِيَت ورقة جديدة وأُضيفت إلى جرتك.");
    setTimeout(() => setJustAdded(false), 900);
  }

  function drawRandom() {
    if (data.achievements.length === 0) return;
    const pick = data.achievements[Math.floor(Math.random() * data.achievements.length)];
    setOpenedNote(pick);
  }

  return (
    <div className="space-y-6 pb-4">
      <PageHeader
        title="جرة الإنجازات"
        subtitle="كل خطوة صغيرة تستحق ورقة مطوية داخل الجرة."
        action={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            aria-label="إضافة ورقة"
            className="h-9 w-9 flex items-center justify-center rounded-full bg-primary text-primary-text cursor-pointer active:scale-90 transition-transform"
          >
            <Plus className="h-4 w-4" />
          </button>
        }
      />

      {/* Centerpiece Illustrated Jar directly on open warm paper */}
      <section className="flex flex-col items-center py-2 space-y-4">
        <StoryIllustration
          name="achievement-jar"
          alt="جرة الإنجازات"
          size="lg"
          className={`h-44 w-44 rounded-3xl transition-transform duration-500 ${justAdded ? "scale-105" : ""}`}
          priority
        />
        <p className="font-editorial text-lg text-ink">
          {data.achievements.length === 0
            ? "الجرة فارغة — ابدأ بأول إنجاز صغير"
            : `${data.achievements.length} ورقة مطوية بانتظارك`}
        </p>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-3.5 w-3.5" />أضف ورقة
          </Button>
          {data.achievements.length > 0 ? (
            <Button size="sm" variant="secondary" onClick={drawRandom}>
              <Shuffle className="h-3.5 w-3.5" />افتح ورقة عشوائية
            </Button>
          ) : null}
        </div>
      </section>

      {/* Stationery Notes List */}
      <section className="space-y-3">
        <SectionHeader title="الأوراق داخل الجرة" withDot />
        {data.achievements.length === 0 ? (
          <EmptyState
            variant="leaf"
            title="لا تقلّل من إنجازاتك الصغيرة"
            description="مكالمة أجّلتها، يوم مشيت فيه، أو عادة حافظت عليها."
          />
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {data.achievements.map((a, idx) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setOpenedNote(a)}
                className="p-3.5 rounded-xl text-start shadow-xs border border-ink/8 cursor-pointer active:scale-95 transition-transform"
                style={{
                  backgroundColor: "var(--surface-alt)",
                  transform: `rotate(${idx % 2 === 0 ? -0.8 : 0.9}deg)`,
                }}
              >
                <p className="text-[10px] text-muted tabular-nums">{a.achievedOn}</p>
                <p className="font-editorial text-[16px] font-bold text-ink leading-snug mt-1 line-clamp-3">
                  {a.title}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Add Note Sheet */}
      <BottomSheet open={addOpen} onClose={() => setAddOpen(false)} title="ورقة إنجاز جديدة">
        <form onSubmit={addAchievement} className="space-y-4">
          <Field label="ما الإنجاز الذي تود الاحتفاظ به؟">
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: أنهيت قراءة فصل كامل اليوم..." />
          </Field>
          <Field label="سطر تأملي (اختياري)">
            <Textarea value={reflection} onChange={(e) => setReflection(e.target.value)} className="min-h-[80px]" />
          </Field>
          <Button type="submit" className="w-full">طَيّ الورقة وإسقاطها في الجرة</Button>
        </form>
      </BottomSheet>

      {/* Opened Note Stationery Modal */}
      <BottomSheet open={Boolean(openedNote)} onClose={() => setOpenedNote(null)} title="ورقة من جرتك">
        {openedNote ? (
          <div className="space-y-4">
            <div className="paper-surface washi-tape rounded-xl p-6 text-center space-y-3 border border-ink/10" style={{ backgroundColor: "var(--surface-alt)" }}>
              <p className="text-xs text-muted tabular-nums">{openedNote.achievedOn}</p>
              <p className="font-editorial text-2xl font-bold text-ink leading-relaxed">{openedNote.title}</p>
              {openedNote.reflection ? (
                <p className="text-sm text-ink/80 leading-relaxed">{openedNote.reflection}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => {
                removeItem("achievements", openedNote.id, true);
                setOpenedNote(null);
              }}
              className="mx-auto flex items-center gap-1 text-xs text-danger cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />حذف هذه الورقة
            </button>
          </div>
        ) : null}
      </BottomSheet>
    </div>
  );
}
