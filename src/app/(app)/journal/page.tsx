"use client";

import React, { useState } from "react";
import { Maximize2, Minimize2, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { PrivacyGate } from "@/components/layout/PrivacyGate";
import { Button, EmptyState, Input, SectionHeader } from "@/components/ui/Primitives";
import { StoryIllustration } from "@/components/ui/StoryIllustration";
import { formatDateLocalized, toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import type { JournalTemplateType } from "@/types/models";

const PROMPTS: { key: JournalTemplateType; label: string; prompt: string }[] = [
  { key: "free", label: "كتابة حرة", prompt: "صفحة بيضاء لكل ما يجول في خاطرك الآن." },
  { key: "brain_dump", label: "تفريغ ذهني", prompt: "ما الذي يشغل بالي؟ اكتب دون ترتيب." },
  { key: "circle_of_control", label: "دائرة التحكم", prompt: "افصل بلطف بين ما أؤثر فيه وما لا أملكه." },
  { key: "emotional", label: "مشاعر اليوم", prompt: "كيف أشعر الآن، وما الذي أحتاجه فعلًا؟" },
  { key: "morning", label: "صباحية", prompt: "بأي نية أفتح هذا اليوم؟" },
  { key: "evening", label: "مسائية", prompt: "ما الذي مرّ بي بهدوء اليوم؟" },
  { key: "self_compassion", label: "رفق بالنفس", prompt: "كلمة طيبة لنفسي كما أقولها لمن أحب." },
  { key: "unsent_letter", label: "رسالة غير مرسلة", prompt: "مساحة خاصة للتعبير دون إرسال." },
  { key: "lessons", label: "درس تعلّمته", prompt: "ملاحظة أريد تذكّرها لاحقًا." },
];

type PaperTexture = "plain" | "ruled" | "dotted";

/**
 * Private Digital Notebook — Day One / Apple Journal inspired writing experience.
 */
export default function JournalPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [template, setTemplate] = useState<JournalTemplateType>("free");
  const [paper, setPaper] = useState<PaperTexture>("ruled");
  const [distractionFree, setDistractionFree] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [canCtrlInput, setCanCtrlInput] = useState("");
  const [cannotCtrlInput, setCannotCtrlInput] = useState("");
  const [canCtrl, setCanCtrl] = useState<string[]>([]);
  const [cannotCtrl, setCannotCtrl] = useState<string[]>([]);

  const todayIso = toISODate();
  const activePrompt = PROMPTS.find((p) => p.key === template) || PROMPTS[0];

  async function saveEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() && canCtrl.length === 0 && cannotCtrl.length === 0) {
      notify("اكتب سطرًا واحدًا على الأقل قبل الحفظ.", "warning");
      return;
    }
    const now = new Date().toISOString();
    await upsertItem("journalEntries", {
      id: uid(),
      userId: profile.id,
      entryDate: todayIso,
      templateType: template,
      title: title.trim() || activePrompt.label,
      content: content.trim(),
      structuredData: template === "circle_of_control" ? { canControl: canCtrl, cannotControl: cannotCtrl } : undefined,
      isPrivate: true,
      tags: [],
      createdAt: now,
      updatedAt: now,
    });
    setTitle("");
    setContent("");
    setCanCtrl([]);
    setCannotCtrl([]);
    setDistractionFree(false);
    notify("حُفظت صفحتك بخصوصية على جهازك.");
  }

  async function convertToTask(text: string) {
    const now = new Date().toISOString();
    await upsertItem("tasks", {
      id: uid(),
      userId: profile.id,
      title: text.slice(0, 120),
      description: "محوّل من اليوميات",
      dueDate: todayIso,
      priority: "medium",
      status: "todo",
      isTopThree: false,
      category: "personal_development",
      tags: [],
      subtasks: [],
      notes: "",
      createdAt: now,
      updatedAt: now,
    });
    notify("تحوّلت الفكرة إلى مهمة.");
  }

  const paperClass = paper === "ruled" ? "paper-ruled" : paper === "dotted" ? "paper-dotted" : "paper-surface";

  return (
    <PrivacyGate moduleKey="journal">
      <div className={distractionFree ? "fixed inset-0 z-50 bg-bg overflow-y-auto px-5 py-6 max-w-[430px] mx-auto" : "space-y-6 pb-4"}>
        {/* Editorial Date Heading */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <StoryIllustration name="journal-notebook" alt="دفتر اليوميات" size="sm" className="h-14 w-14 rounded-2xl shadow-2xs" priority />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-primary tracking-wide">
                دفتر اليوميات الخاص
              </p>
              <h1 className="font-editorial text-[22px] font-bold text-ink leading-tight mt-0.5 truncate">
                {formatDateLocalized(todayIso, profile.preferredLanguage, { weekday: "long", day: "numeric", month: "long" })}
              </h1>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDistractionFree((v) => !v)}
            aria-label="وضع الكتابة الهادئة"
            className="h-9 w-9 shrink-0 flex items-center justify-center rounded-full bg-surface border border-ink/10 text-primary cursor-pointer"
          >
            {distractionFree ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>

        {/* Prompt Ribbon */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {PROMPTS.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => setTemplate(p.key)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                template === p.key
                  ? "bg-primary text-primary-text"
                  : "text-muted hover:text-ink"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Tactile Paper Writing Surface */}
        <form onSubmit={saveEntry} className="space-y-3">
          <div className={`${paperClass} rounded-2xl border border-primary/18 px-5 py-5 space-y-3 shadow-xs`}>
            <p className="font-editorial text-[16px] italic text-primary/90">
              {activePrompt.prompt}
            </p>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="عنوان الصفحة (اختياري)"
              className="field-line w-full bg-transparent font-editorial text-[18px] font-bold text-ink placeholder:text-muted/80 pb-1.5 hairline-b"
            />

            {template === "circle_of_control" ? (
              <div className="space-y-3 py-2">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-primary">أشياء يمكنني التأثير فيها</p>
                  <div className="flex gap-1.5">
                    <Input value={canCtrlInput} onChange={(e) => setCanCtrlInput(e.target.value)} placeholder="أضف..." className="min-h-[38px] text-xs" />
                    <Button type="button" size="sm" onClick={() => { if (canCtrlInput.trim()) { setCanCtrl([...canCtrl, canCtrlInput.trim()]); setCanCtrlInput(""); } }}><Plus className="h-3.5 w-3.5" /></Button>
                  </div>
                  <div className="flex flex-wrap gap-1">{canCtrl.map((c, i) => <span key={i} className="rounded-md bg-primary/12 px-2 py-0.5 text-xs text-ink">{c}</span>)}</div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-muted">أشياء أتركها خارج سيطرتي</p>
                  <div className="flex gap-1.5">
                    <Input value={cannotCtrlInput} onChange={(e) => setCannotCtrlInput(e.target.value)} placeholder="أضف..." className="min-h-[38px] text-xs" />
                    <Button type="button" size="sm" variant="secondary" onClick={() => { if (cannotCtrlInput.trim()) { setCannotCtrl([...cannotCtrl, cannotCtrlInput.trim()]); setCannotCtrlInput(""); } }}><Plus className="h-3.5 w-3.5" /></Button>
                  </div>
                  <div className="flex flex-wrap gap-1">{cannotCtrl.map((c, i) => <span key={i} className="rounded-md bg-surface-alt px-2 py-0.5 text-xs text-muted">{c}</span>)}</div>
                </div>
              </div>
            ) : null}

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="ابدئي الكتابة هنا…"
              className={`field-line w-full bg-transparent text-[15px] text-ink placeholder:text-muted/80 resize-none ${
                distractionFree ? "min-h-[55vh]" : "min-h-[200px]"
              } ${paper === "ruled" ? "leading-[32px]" : "leading-relaxed"}`}
            />
          </div>

          {/* Minimal Toolbar */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 text-[11px] text-muted">
              {(["ruled", "dotted", "plain"] as PaperTexture[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPaper(p)}
                  className={`rounded-lg px-2.5 py-1 cursor-pointer ${paper === p ? "bg-surface-alt text-ink font-semibold" : "hover:text-ink"}`}
                >
                  {p === "ruled" ? "مسطّر" : p === "dotted" ? "منقّط" : "أملس"}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {template === "brain_dump" && content.trim() ? (
                <button type="button" onClick={() => convertToTask(content.split("\n")[0])} className="text-[11px] font-medium text-primary cursor-pointer">
                  حوّل لمهمة
                </button>
              ) : null}
              <Button type="submit" size="sm" className="bg-primary text-primary-text">
                حفظ الصفحة
              </Button>
            </div>
          </div>
        </form>

        {/* Bound Journal Archive */}
        {!distractionFree ? (
          <section className="space-y-3 pt-2">
            <SectionHeader title={`صفحاتك المحفوظة (${data.journalEntries.length})`} withDot />
            {data.journalEntries.length === 0 ? (
              <EmptyState
                variant="notebook"
                title="دفترك ينتظر أول سطر"
                description="لا توجد قواعد ولا تقييم — كل ما يُكتب هنا يبقى خاصًا بك وحدك."
              />
            ) : (
              <div className="divide-y divide-ink/8">
                {data.journalEntries.map((entry) => (
                  <article key={entry.id} className="py-4 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[11px] font-medium text-primary tabular-nums">
                        {entry.entryDate} • {PROMPTS.find((p) => p.key === entry.templateType)?.label || entry.templateType}
                      </span>
                      <button type="button" onClick={() => removeItem("journalEntries", entry.id, true)} aria-label="حذف" className="text-muted/50 hover:text-danger cursor-pointer">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <h3 className="font-editorial text-xl font-bold text-ink">{entry.title}</h3>
                    {entry.content ? (
                      <p className="text-[14px] text-ink/85 leading-relaxed whitespace-pre-wrap line-clamp-5">{entry.content}</p>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </PrivacyGate>
  );
}
