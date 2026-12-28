"use client";

import React, { useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { BottomSheet, Button } from "@/components/ui/Primitives";
import { Sticker, type StickerName } from "@/components/ui/DiaryArt";
import type { JournalPaper } from "@/types/models";
import styles from "./notebook.module.css";

export function NotebookPaper({
  paper = "ruled",
  sticker,
  label,
  date,
  title,
  children,
  footer,
  onTurn,
}: {
  paper?: JournalPaper;
  sticker: StickerName;
  label: React.ReactNode;
  date: React.ReactNode;
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onTurn?: (direction: 1 | -1) => void;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  return (
    <article
      className={styles.book}
      data-paper={paper}
      onTouchStart={(e) => {
        const touch = e.touches[0];
        start.current = onTurn && e.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchCancel={() => {
        start.current = null;
      }}
      onTouchEnd={(e) => {
        const origin = start.current;
        start.current = null;
        if (!origin || !onTurn || window.getSelection()?.toString()) return;
        const touch = e.changedTouches[0];
        const dx = touch.clientX - origin.x,
          dy = touch.clientY - origin.y;
        if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 2) {
          const next = document.documentElement.dir === "rtl" ? dx > 0 : dx < 0;
          onTurn(next ? 1 : -1);
        }
      }}
    >
      <div className={styles.leaf}>
        <div className={styles.rings} aria-hidden />
        <div className={styles.flag} aria-hidden />
        <div className={styles.heading}>
          <div className={styles.meta}>
            <div className={styles.kind}>{label}</div>
            <div className={styles.date}>{date}</div>
          </div>
          <Sticker name={sticker} className={styles.stamp} />
        </div>
        <div className={styles.title}>{title}</div>
        <div className={styles.body}>{children}</div>
        <footer className={styles.foot}>{footer}</footer>
      </div>
    </article>
  );
}

export function NotebookReader({
  title,
  text,
  date,
  label,
  paper,
  sticker,
  page,
  total,
  indexLabel,
  onBack,
  onEdit,
  onDelete,
  onPage,
  children,
  actions,
}: {
  title: string;
  text: string;
  date: string;
  label: string;
  paper?: JournalPaper;
  sticker: StickerName;
  page: number;
  total: number;
  indexLabel: string;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onPage: (page: number) => void;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  React.useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [page]);
  function turn(direction: 1 | -1) {
    const destination = page + direction;
    if (destination > 0 && destination <= total) onPage(destination);
  }
  return (
    <div className={styles.reader}>
      <div className={styles.toolbar}>
        <button type="button" onClick={onBack}>
          <ArrowRight size={18} className="ltr:rotate-180" />
          {indexLabel}
        </button>
        <button type="button" onClick={onEdit}>
          <Pencil size={16} />
          تعديل
        </button>
        <button type="button" aria-label="حذف الصفحة" onClick={() => setConfirm(true)}>
          <Trash2 size={17} />
        </button>
      </div>
      <NotebookPaper
        key={page}
        paper={paper}
        sticker={sticker}
        date={date}
        label={label}
        title={
          <h1 ref={heading} tabIndex={-1} dir="auto">
            {title}
          </h1>
        }
        onTurn={turn}
        footer={<span>❧ &nbsp; {page} &nbsp; ❧</span>}
      >
        {text && (
          <p dir="auto" className={styles.text}>
            {text}
          </p>
        )}
        {children}
      </NotebookPaper>
      <nav className={styles.pager} aria-label="تقليب الصفحات">
        <button type="button" disabled={page <= 1} onClick={() => turn(-1)}>
          <ChevronRight size={18} className="ltr:rotate-180" />
          السابقة
        </button>
        <span aria-live="polite">
          صفحة {page} من {total}
        </span>
        <button type="button" disabled={page >= total} onClick={() => turn(1)}>
          التالية
          <ChevronLeft size={18} className="ltr:rotate-180" />
        </button>
      </nav>
      {actions && <div className={styles.actions}>{actions}</div>}
      <BottomSheet
        open={confirm}
        title="حذف الصفحة؟"
        sticker="letter"
        onClose={() => {
          if (!deleting) setConfirm(false);
        }}
      >
        <p className="break-words mb-4">هل تريدين حذف «{title}» من الدفتر؟</p>
        <div className="flex gap-2">
          <Button className="flex-1" disabled={deleting} variant="secondary" onClick={() => setConfirm(false)}>
            إلغاء
          </Button>
          <Button
            className="flex-1"
            disabled={deleting}
            variant="danger"
            onClick={async () => {
              setDeleting(true);
              try {
                await onDelete();
              } finally {
                setDeleting(false);
                setConfirm(false);
              }
            }}
          >
            حذف
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
