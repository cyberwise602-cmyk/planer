"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, NotebookPen, Search, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { PrivacyGate } from "@/components/layout/PrivacyGate";
import { NotebookReader } from "@/components/notebook/Notebook";
import { Button } from "@/components/ui/Primitives";
import { Sticker, diaryImage } from "@/components/ui/DiaryArt";
import { formatDateLocalized, normalizeArabic } from "@/lib/domain/dates";
import { controlLists, drawing, matchesEntry, pagesNewestFirst, prompts } from "./journal";
import { JournalEditor } from "./JournalEditor";
import styles from "./journal.module.css";

export default function JournalPage() {
  return (
    <PrivacyGate moduleKey="journal">
      <Journal />
    </PrivacyGate>
  );
}

function Journal() {
  const { profile, data, removeItem } = useApp();
  const pages = useMemo(() => pagesNewestFirst(data.journalEntries), [data.journalEntries]);
  const [selected, setSelected] = useState<string>();
  const [writing, setWriting] = useState(!pages.length);
  const [query, setQuery] = useState("");
  const position = pages.findIndex((p) => p.id === selected);
  const opened = pages[position];
  const term = normalizeArabic(query);
  const results = pages.filter((entry) => matchesEntry(entry, term));
  const locale = profile.preferredLanguage;

  function read(id?: string) {
    setWriting(false);
    setSelected(id);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function create() {
    setSelected(undefined);
    setWriting(true);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  if (writing) return <JournalEditor original={opened} onSaved={read} onClose={() => read(selected)} />;

  if (opened)
    return (
      <NotebookReader
        title={opened.title || prompts[opened.templateType]?.label || "مذكّراتي"}
        text={opened.content}
        label={prompts[opened.templateType]?.label ?? "يوميّاتي"}
        date={formatDateLocalized(opened.entryDate, locale)}
        paper={opened.paper}
        sticker={drawing(opened)}
        page={pages.length - position}
        total={pages.length}
        indexLabel="فهرس الدفتر"
        onPage={(page) => read(pages[pages.length - page].id)}
        onBack={() => read()}
        onEdit={() => setWriting(true)}
        onDelete={async () => {
          await removeItem("journalEntries", opened.id, true);
          read();
        }}
        actions={
          <Button variant="secondary" onClick={create}>
            <NotebookPen size={17} />
            صفحة جديدة
          </Button>
        }
      >
        {controlLists(opened).map(
          ({ label, values }) =>
            values.length > 0 && (
              <section key={label} className={styles.reflection}>
                <h2>{label}</h2>
                <ul>
                  {values.map((item, i) => (
                    <li key={i} dir="auto">
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            ),
        )}
      </NotebookReader>
    );

  return (
    <div className={styles.index}>
      <header className={styles.cover}>
        <img className={styles.scene} src={diaryImage("desk")} alt="" />
        <div className={styles.bookplate}>
          <Sticker name="bow" />
          <h1>مذكّراتي</h1>
          <p>{profile.fullName.trim() || "دفتر اليوميّات"} </p>
        </div>
      </header>
      <div className={styles.tools}>
        <h2>
          <BookOpen size={20} />
          فهرس الدفتر
        </h2>
        <Button onClick={create}>
          <NotebookPen size={17} />
          صفحة جديدة
        </Button>
      </div>
      {pages.length > 0 && (
        <div className={styles.search}>
          <Search size={18} aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="البحث في المذكّرات"
            placeholder="ابحثي عن كلمة أو تاريخ…"
          />
          {query && (
            <button aria-label="مسح البحث" onClick={() => setQuery("")}>
              <X size={16} />
            </button>
          )}
        </div>
      )}
      {!results.length && (
        <div className={styles.empty} role="status">
          <Sticker name={term ? "books" : "classic/book"} />
          <p>{term ? "لم أجد صفحة بهذا البحث." : "دفتركِ ينتظر أوّل حكاية."}</p>
          {term && (
            <Button variant="ghost" onClick={() => setQuery("")}>
              عرض كل الصفحات
            </Button>
          )}
        </div>
      )}
      <div className={styles.pages}>
        {results.map((entry) => {
          const snippet =
            entry.content ||
            controlLists(entry)
              .flatMap((s) => s.values)
              .join(" · ");
          return (
            <button key={entry.id} className={styles.preview} onClick={() => read(entry.id)}>
              <span className={styles.tape} aria-hidden />
              <time dateTime={entry.entryDate}>
                {formatDateLocalized(entry.entryDate, locale, {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </time>
              <strong dir="auto">{entry.title || prompts[entry.templateType]?.label}</strong>
              <span className={styles.snippet} dir="auto">
                {snippet}
              </span>
              <span className={styles.caption}>
                {prompts[entry.templateType]?.label}
                <Sticker name={drawing(entry)} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
