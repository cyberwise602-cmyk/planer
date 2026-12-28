"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronDown, Maximize2, Minimize2, Palette, Plus, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { NotebookPaper } from "@/components/notebook/Notebook";
import { BottomSheet, Button, Input } from "@/components/ui/Primitives";
import { Sticker } from "@/components/ui/DiaryArt";
import { toISODate } from "@/lib/domain/dates";
import { taskFor } from "@/lib/domain/planner";
import { uid } from "@/lib/utils";
import type { JournalEntry, JournalPaper, JournalTemplateType } from "@/types/models";
import { controlLists, drawing, prompts, stamps } from "./journal";
import styles from "./journal.module.css";

const papers = { ruled: "مسطّر", dotted: "منقّط", plain: "سادة" } as const;
const lists = ["canControl", "cannotControl"] as const;
type ListKey = (typeof lists)[number];

export function JournalEditor({
  original,
  onSaved,
  onClose,
}: {
  original?: JournalEntry;
  onSaved: (id: string) => void;
  onClose: () => void;
}) {
  const { profile, upsertItem, notify } = useApp();
  const today = toISODate(new Date(), profile.timezone);
  const [initial] = useState<JournalEntry>(() => {
    const now = new Date().toISOString();
    return (
      original ?? {
        id: uid(),
        userId: profile.id,
        entryDate: today,
        templateType: "free",
        title: "",
        content: "",
        tags: [],
        isPrivate: true,
        createdAt: now,
        updatedAt: now,
      }
    );
  });
  const [draft, setDraft] = useState(initial);
  const [inputs, setInputs] = useState({ canControl: "", cannotControl: "" });
  const [sheet, open] = useState<"templates" | "style" | "cancel">();
  const [quiet, setQuiet] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = prompts[draft.templateType] ?? prompts.free;
  const paper = draft.paper ?? "ruled";
  const dirty =
    JSON.stringify(initial) !== JSON.stringify(draft) || !!inputs.canControl || !!inputs.cannotControl;
  const circle = draft.templateType === "circle_of_control";
  const hasIdeas = lists.some((key) => draft.structuredData?.[key]?.length || inputs[key].trim());

  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function patch(change: Partial<JournalEntry>) {
    setDraft((prev) => ({ ...prev, ...change }));
  }
  function withInput(key: ListKey) {
    const items = draft.structuredData?.[key] || [];
    const text = inputs[key].trim();
    return text ? [...items, text] : items;
  }
  function add(key: ListKey) {
    patch({ structuredData: { ...draft.structuredData, [key]: withInput(key) } });
    setInputs({ ...inputs, [key]: "" });
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!draft.content.trim() && !hasIdeas && !(original && draft.title.trim())) {
      notify("اكتبي سطرًا واحدًا على الأقل قبل الحفظ.", "warning");
      return;
    }
    const entry: JournalEntry = {
      ...draft,
      title: draft.title.trim() || active.label,
      content: draft.content.trim(),
      paper,
      sticker: drawing(draft),
      structuredData:
        circle || hasIdeas
          ? {
              ...draft.structuredData,
              canControl: withInput("canControl"),
              cannotControl: withInput("cannotControl"),
            }
          : draft.structuredData,
      updatedAt: new Date().toISOString(),
    };
    setBusy(true);
    try {
      await upsertItem("journalEntries", entry);
      onSaved(entry.id);
      notify("حُفظت صفحتكِ في الدفتر.");
    } catch {
      notify("تعذّر حفظ الصفحة. تحقّقي من مساحة جهازكِ وحاولي ثانية.", "warning");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className={styles.editor} data-quiet={quiet}>
      <div className={styles.tools}>
        <button
          type="button"
          className={styles.back}
          disabled={busy}
          onClick={() => (dirty ? open("cancel") : onClose())}
        >
          <ArrowRight className="ltr:rotate-180" size={18} />
          {original ? "العودة للقراءة" : "فهرس الدفتر"}
        </button>
        <button
          type="button"
          className={styles.quiet}
          aria-pressed={quiet}
          aria-label="وضع الكتابة الهادئة"
          onClick={() => setQuiet(!quiet)}
        >
          {quiet ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
      </div>
      <NotebookPaper
        paper={paper}
        sticker={drawing(draft)}
        label={
          <button type="button" className={styles.template} onClick={() => open("templates")}>
            {active.label}
            <ChevronDown size={15} />
          </button>
        }
        date={
          <input
            type="date"
            required
            aria-label="تاريخ الصفحة"
            className={styles.date}
            value={draft.entryDate}
            onChange={(e) => patch({ entryDate: e.target.value })}
          />
        }
        title={
          <input
            dir="auto"
            aria-label="عنوان الصفحة"
            className={styles.title}
            placeholder="عنوان الصفحة (اختياري)"
            value={draft.title}
            onChange={(e) => patch({ title: e.target.value })}
          />
        }
        footer={<span className={styles.signature}>{profile.fullName || "مذكّراتي"} ♡</span>}
      >
        {(circle || hasIdeas) &&
          controlLists(draft).map(({ label, values }, index) => {
            const key = lists[index];
            return (
              <section key={key} className={styles.group}>
                <h2>{label}</h2>
                <div className="flex items-center gap-1">
                  <Input
                    aria-label={label}
                    placeholder="أضيفي فكرة…"
                    value={inputs[key]}
                    onChange={(e) => setInputs({ ...inputs, [key]: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        add(key);
                      }
                    }}
                  />
                  <Button size="icon" aria-label={"إضافة إلى " + label} onClick={() => add(key)}>
                    <Plus size={17} />
                  </Button>
                </div>
                {values.map((value, i) => (
                  <div className={styles.idea} key={i}>
                    {value}
                    <button
                      type="button"
                      aria-label={"إزالة " + value}
                      onClick={() =>
                        patch({
                          structuredData: { ...draft.structuredData, [key]: values.filter((_, n) => n !== i) },
                        })
                      }
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </section>
            );
          })}
        <textarea
          className={styles.writing}
          dir="auto"
          aria-label="نص المذكّرة"
          rows={quiet ? 14 : 7}
          value={draft.content}
          placeholder={active.hint}
          onChange={(e) => patch({ content: e.target.value })}
        />
      </NotebookPaper>
      <div className={styles.tools}>
        {!quiet && (
          <button className={styles.customize} type="button" onClick={() => open("style")}>
            <Palette size={18} /> الورق والملصقات
          </button>
        )}
        <Button className="ms-auto" type="submit" disabled={busy}>
          <Check size={17} />
          {original ? "حفظ التعديلات" : "حفظ الصفحة"}
        </Button>
      </div>
      {draft.templateType === "brain_dump" && draft.content.trim() && (
        <Button
          variant="ghost"
          onClick={async () => {
            const title = draft.content.trim().split("\n")[0].slice(0, 120);
            await upsertItem("tasks", {
              ...taskFor(profile.id, title, today),
              description: "محوّل من اليوميات",
            });
            notify("تحوّلت الفكرة إلى مهمة.");
          }}
        >
          تحويل أوّل سطر إلى مهمة
        </Button>
      )}

      <BottomSheet
        open={sheet === "templates"}
        title="بماذا نبدأ؟"
        sticker="ink"
        onClose={() => open(undefined)}
      >
        <div className={styles.templates}>
          {(Object.keys(prompts) as JournalTemplateType[]).map((key) => (
            <button
              type="button"
              key={key}
              aria-pressed={draft.templateType === key}
              onClick={() => {
                patch({ templateType: key });
                open(undefined);
              }}
            >
              <Sticker name={prompts[key].art} />
              {prompts[key].label}
            </button>
          ))}
        </div>
      </BottomSheet>
      <BottomSheet open={sheet === "style"} title="زينة الصفحة" sticker="bow" onClose={() => open(undefined)}>
        <h3 className="mb-2 font-bold">الورق</h3>
        <div className={styles.papers}>
          {(Object.keys(papers) as JournalPaper[]).map((key) => (
            <button type="button" key={key} aria-pressed={paper === key} onClick={() => patch({ paper: key })}>
              <span data-paper={key} />
              {papers[key]}
            </button>
          ))}
        </div>
        <h3 className="mb-2 mt-5 font-bold">ملصق الصفحة</h3>
        <div className={styles.stamps}>
          {(Object.keys(stamps) as (keyof typeof stamps)[]).map((key) => (
            <button
              type="button"
              key={key}
              aria-label={stamps[key]}
              aria-pressed={drawing(draft) === key}
              onClick={() => patch({ sticker: key })}
            >
              <Sticker name={key} />
            </button>
          ))}
        </div>
        <Button className="w-full mt-4" onClick={() => open(undefined)}>
          تمّ
        </Button>
      </BottomSheet>
      <BottomSheet
        open={sheet === "cancel"}
        title="تغييرات غير محفوظة"
        sticker="letter"
        onClose={() => open(undefined)}
      >
        <p className="mb-4">هل تودّين متابعة الكتابة أم تجاهل التغييرات؟</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => open(undefined)}>متابعة الكتابة</Button>
          <Button variant="ghost" className="text-danger" onClick={onClose}>
            تجاهل التغييرات
          </Button>
        </div>
      </BottomSheet>
    </form>
  );
}
