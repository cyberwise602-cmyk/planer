"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen, BriefcaseBusiness, Check, FileText, GraduationCap, Inbox, LayoutGrid,
  Lightbulb, List, ListPlus, NotebookPen, Plus, Search, Star, Trash2, X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/Primitives";
import { Sticker, type StickerName } from "@/components/ui/DiaryArt";
import { NotebookReader } from "@/components/notebook/Notebook";
import { formatDateLocalized, normalizeArabic, toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import type { Note } from "@/types/models";
import styles from "./notes.module.css";

const FOLDERS = [
  { key: "inbox", label: "الوارد", icon: Inbox, color: "#82adcf" },
  { key: "ideas", label: "أفكار", icon: Lightbulb, color: "#ecaa6e" },
  { key: "study", label: "دراسة", icon: GraduationCap, color: "#ac91d4" },
  { key: "work", label: "عمل", icon: BriefcaseBusiness, color: "#7bb6a5" },
  { key: "research", label: "أبحاث", icon: BookOpen, color: "#dd9093" },
  { key: "lessons", label: "دروس", icon: NotebookPen, color: "#8e9fda" },
];

const FILTERS = [
  { key: "all", label: "الكل", icon: FileText, color: "var(--primary)" },
  { key: "favorites", label: "المفضلة", icon: Star, color: "#e6b449" },
  ...FOLDERS,
];

const bookmarks: Record<string, StickerName> = {
  inbox: "letter", ideas: "classic/tulip", study: "classic/book",
  work: "ink", research: "books", lessons: "classic/leaf",
};

function matchesFolder(note: Note, key: string) {
  return key === "all" || (key === "favorites" ? note.isFavorite : note.folder === key);
}

function matchesSearch(note: Note, term: string) {
  return !term || [note.title, note.content, ...note.tags].some(value => normalizeArabic(value).includes(term));
}

function noteDraft(folder: string, note?: Note) {
  return {
    note,
    title: note?.title ?? "",
    content: note?.content ?? "",
    folder: note?.folder ?? folder,
    tags: note?.tags.join("، ") ?? "",
  };
}

export default function NotesPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [filter, setFilter] = useState(FILTERS[0]);
  const [query, setQuery] = useState("");
  const [grid, setGrid] = useState(true);
  const [reading, setReading] = useState<string>();
  const [draft, setDraft] = useState<ReturnType<typeof noteDraft> | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [saving, setSaving] = useState(false);

  const term = normalizeArabic(query).replace(/^#/, "");
  const matches = useMemo(
    () => data.notes.filter(n => !n.isArchived && matchesSearch(n, term)),
    [data.notes, term]
  );
  const list = matches.filter(n => matchesFolder(n, filter.key));
  const position = list.findIndex(n => n.id === reading);
  const opened = list[position];
  const defaultFolder = FOLDERS.find(f => f.key === filter.key)?.key ?? "ideas";

  function openEditor(note?: Note) {
    setConfirmClose(false);
    setDraft(noteDraft(defaultFolder, note));
  }

  function closeEditor() {
    if (!draft || saving) return;
    const original = noteDraft(defaultFolder, draft.note);
    if (draft.title !== original.title || draft.content !== original.content ||
        draft.tags !== original.tags || draft.folder !== original.folder) {
      setConfirmClose(!confirmClose);
      return;
    }
    setDraft(null);
  }

  async function saveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!draft?.title.trim() || saving) return;
    const now = new Date().toISOString();
    const note: Note = {
      ...(draft.note ?? {
        id: uid(), userId: profile.id, templateType: "general", links: [],
        isFavorite: false, isArchived: false, createdAt: now,
      }),
      title: draft.title.trim(),
      content: draft.content,
      folder: draft.folder,
      tags: draft.note && draft.tags === draft.note.tags.join("، ")
        ? draft.note.tags
        : draft.tags.split(/[،,]/).map(tag => tag.trim().replace(/^#/, "")).filter(Boolean),
      updatedAt: now,
    };

    setSaving(true);
    try {
      await upsertItem("notes", note);
      if (!matchesFolder(note, filter.key)) setFilter(FILTERS[0]);
      if (!matchesSearch(note, term)) setQuery("");
      setDraft(null);
      setReading(note.id);
      notify("تم حفظ الملاحظة.");
    } finally {
      setSaving(false);
    }
  }

  async function convertToTask(titleText: string) {
    const now = new Date().toISOString();
    await upsertItem("tasks", {
      id: uid(),
      userId: profile.id,
      title: titleText,
      description: "محوّلة من الملاحظات",
      dueDate: toISODate(),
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
    notify("تم تحويل الملاحظة إلى مهمة.");
  }

  return (
    <div className="space-y-5">
      {opened ? (
        <NotebookReader
          key={opened.id}
          title={opened.title}
          text={opened.content}
          label={FOLDERS.find(f => f.key === opened.folder)?.label ?? opened.folder}
          sticker={bookmarks[opened.folder] ?? "classic/book"}
          date={formatDateLocalized(toISODate(new Date(opened.createdAt),profile.timezone),profile.preferredLanguage)}
          page={list.length - position}
          total={list.length}
          indexLabel="ملاحظاتي"
          onBack={() => setReading(undefined)}
          onPage={page => setReading(list[list.length-page].id)}
          onEdit={() => openEditor(opened)}
          onDelete={async () => { await removeItem("notes", opened.id, true); setReading(undefined); }}
          actions={
            <Button variant="secondary" onClick={() => convertToTask(opened.title)}>
              <ListPlus size={17}/> تحويل لمهمة
            </Button>
          }
        >
          {opened.tags.length > 0 && (
            <p className="font-sans text-sm leading-9 text-primary">{opened.tags.map(t => `#${t}`).join("  ")}</p>
          )}
        </NotebookReader>
      ) : (
      <>
      <PageHeader title="ملاحظاتي" subtitle="أفكاركِ وملخّصاتكِ في مكان واحد." />

      <div className="flex gap-2">
        <div className="field-frame flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-line bg-surface ps-3 text-muted">
          <Search size={18} className="shrink-0" />
          <input
            aria-label="البحث في الملاحظات والوسوم"
            placeholder="ابحثي في ملاحظاتكِ"
            className="min-h-11 w-full flex-1 bg-transparent text-ink placeholder:text-muted"
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          {query && (
            <button type="button" aria-label="مسح البحث" className="grid size-10 shrink-0 place-items-center" onClick={() => setQuery("")}>
              <X size={17} />
            </button>
          )}
        </div>
        <Button onClick={() => openEditor()} aria-label="ملاحظة جديدة" className="shrink-0 rounded-2xl px-3 font-bold">
          <Plus size={18} /> ملاحظة
        </Button>
      </div>

      <div role="group" aria-label="مجلدات الملاحظات" className="grid grid-cols-4 gap-x-1 gap-y-3 sm:grid-cols-8">
        {FILTERS.map(folder => {
          const { key, label, icon: Icon, color } = folder;
          const count = matches.filter(n => matchesFolder(n, key)).length;
          return (
            <button
              type="button"
              key={key}
              aria-pressed={filter.key === key}
              onClick={() => setFilter(folder)}
              className={styles.folder}
              style={{ "--folder": color } as React.CSSProperties}
            >
              <span className={styles.cover}>
                <Icon size={19} strokeWidth={1.8} />
                {count > 0 && <span className={styles.count}>{count}</span>}
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {list.length > 0 ? (
        <section className="space-y-3">
          <div className="spread border-t border-line pt-3">
            <h2 className="text-base font-extrabold" aria-live="polite">
              {term ? "نتائج البحث" : filter.key === "all" ? "كل الملاحظات" : filter.label}
              <span className="ms-2 text-sm font-semibold text-muted">{list.length}</span>
            </h2>
            <div className="flex rounded-xl bg-surface-alt p-1" role="group" aria-label="طريقة العرض">
              {[{ value: true, label: "بطاقات", icon: LayoutGrid }, { value: false, label: "قائمة", icon: List }].map(({ value, label, icon: Icon }) => (
                <button
                  type="button"
                  key={label}
                  aria-label={label}
                  aria-pressed={grid === value}
                  onClick={() => setGrid(value)}
                  className="grid size-9 place-items-center rounded-lg text-muted aria-pressed:bg-surface aria-pressed:text-primary aria-pressed:shadow-sm"
                >
                  <Icon size={17} />
                </button>
              ))}
            </div>
          </div>
          <div className={grid ? styles.grid : "grid gap-4"}>
            {list.map(note => {
              const folder = FOLDERS.find(f => f.key === note.folder);
              const date = toISODate(new Date(note.createdAt), profile.timezone);
              return (
                <article key={note.id} className={styles.paper} style={{ "--folder": folder?.color ?? "var(--primary)" } as React.CSSProperties}>
                  <div className="flex items-center justify-between gap-1">
                    <span className={styles.label}>{folder?.label ?? note.folder}</span>
                    <button
                      type="button"
                      className="-me-2 grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-surface aria-pressed:text-primary"
                      aria-label={`تفضيل «${note.title}»`}
                      aria-pressed={note.isFavorite}
                      onClick={() => upsertItem("notes", { ...note, isFavorite: !note.isFavorite })}
                    >
                      <Star size={18} fill={note.isFavorite ? "currentColor" : "none"} />
                    </button>
                  </div>
                  <button type="button" className={styles.preview} title="قراءة الملاحظة" aria-label={`قراءة «${note.title}»`} onClick={() => setReading(note.id)}>
                    <span className="line-clamp-2 text-base font-extrabold leading-relaxed" dir="auto">{note.title}</span>
                    {note.content && <span dir="auto" className={`mt-1 whitespace-pre-wrap text-sm leading-relaxed text-ink/85 ${grid ? "line-clamp-4" : "block"}`}>{note.content}</span>}
                    {note.tags.length > 0 && (
                      <span className="mt-2 line-clamp-2 text-xs font-semibold leading-relaxed text-primary">
                        {note.tags.map(t => `#${t}`).join("  ")}
                      </span>
                    )}
                  </button>
                  <time className="mb-2 block text-xs text-muted" dateTime={date}>
                    {formatDateLocalized(date, "ar", { year: "numeric", month: "long", day: "numeric" })}
                  </time>
                  <div className="flex items-center justify-between border-t border-dashed border-line">
                    <button type="button" onClick={() => convertToTask(note.title)} className="flex min-h-10 items-center gap-1 text-xs font-bold text-primary hover:underline">
                      <ListPlus size={16} /> تحويل لمهمة
                    </button>
                    <button type="button" aria-label={`حذف «${note.title}»`} onClick={() => removeItem("notes", note.id, true)} className="-me-2 grid size-10 shrink-0 place-items-center rounded-full text-muted hover:text-danger">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <section className={styles.blank} aria-live="polite">
          <Sticker name={term ? "books" : filter.key === "favorites" ? "letter" : "ink"} className="size-20" />
          {term ? (
            <>
              <h2>لا توجد نتائج هنا</h2>
              <Button variant="outline" onClick={() => { setQuery(""); setFilter(FILTERS[0]); }}>عرض كل الملاحظات</Button>
            </>
          ) : filter.key === "favorites" ? (
            <>
              <h2>لا توجد ملاحظات مفضّلة</h2>
              <p className="text-sm text-muted">اضغطي على النجمة بجانب الملاحظة لتظهر هنا.</p>
            </>
          ) : (
            <>
              <h2>{filter.key === "all" ? "ما الذي يدور في بالكِ؟" : "هذا المجلد فارغ"}</h2>
              <Button variant="outline" onClick={() => openEditor()}><NotebookPen size={17} /> {filter.key === "all" ? "اكتبي أول ملاحظة" : "أضيفي ملاحظة هنا"}</Button>
            </>
          )}
        </section>
      )}

      </>
      )}
      <BottomSheet open={!!draft} onClose={closeEditor} title={draft?.note ? "تعديل الملاحظة" : "ملاحظة جديدة"}>
        {draft && (confirmClose ? (
          <div className="space-y-4">
            <p>لديكِ تغييرات لم تُحفظ. هل تريدين تجاهلها؟</p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setConfirmClose(false)}>متابعة الكتابة</Button>
              <Button variant="ghost" className="text-danger" onClick={() => setDraft(null)}>تجاهل التغييرات</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={saveNote} className="space-y-4">
            <Input required autoFocus={!draft.note} aria-label="العنوان" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="عنوان الملاحظة" className="font-bold" />
            <Field label="المحتوى" hint="يمكنكِ استخدام Markdown لتنسيق النص.">
              <Textarea className="letter-paper" rows={6} value={draft.content} onChange={e => setDraft({ ...draft, content: e.target.value })} placeholder="اكتبي هنا…" />
            </Field>
            <div className="grid gap-3 min-[420px]:grid-cols-[1fr_1.5fr]">
              <Field label="المجلد" className="min-w-0">
                <Select value={draft.folder} onChange={e => setDraft({ ...draft, folder: e.target.value })}>
                  {!FOLDERS.some(f => f.key === draft.folder) && <option value={draft.folder}>{draft.folder}</option>}
                  {FOLDERS.map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
                </Select>
              </Field>
              <Field label="الوسوم" className="min-w-0">
                <Input value={draft.tags} onChange={e => setDraft({ ...draft, tags: e.target.value })} placeholder="مثال: قراءة، إلهام" />
              </Field>
            </div>
            <Button type="submit" disabled={saving || !draft.title.trim()} className="w-full">
              <Check size={17} /> {draft.note ? "حفظ التعديلات" : "حفظ الملاحظة"}
            </Button>
          </form>
        ))}
      </BottomSheet>
    </div>
  );
}
