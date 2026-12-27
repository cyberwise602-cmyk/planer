"use client";

import { useState, type CSSProperties, type FormEvent } from "react";
import { BookOpen, Check, ChevronDown, ImagePlus, LayoutGrid, List, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, Field, Input, ProgressBar, Select, Textarea } from "@/components/ui/Primitives";
import { diaryImage } from "@/components/ui/DiaryArt";
import { contrastRatio } from "@/lib/themes";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import type { Book } from "@/types/models";
import styles from "./library.module.css";

const statuses: Record<Book["status"], string> = {
  want_to_read: "أرغب بقراءته",
  reading: "أقرأه حاليًا",
  completed: "مكتمل",
  paused: "متوقف مؤقتًا",
};

const covers = [
  { art: "morning", name: "صباح وردي", color: "#943F5F" },
  { art: "garden", name: "بين الزهور", color: "#3B6C5C" },
  { art: "bedroom", name: "ليلة هادئة", color: "#534578" },
  { art: "summit", name: "رحلة جبلية", color: "#315A7A" },
] as const;

type Cover = typeof covers[number];
type Editor = { book?: Book; design: Cover };

function designFor(book: Book) {
  const chosen = covers.find(c => c.art === book.coverArt);
  if (chosen) return chosen;
  // Give books saved before artwork was available a stable illustration.
  const seed = Array.from(book.id).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return covers[seed % covers.length];
}

function BookCover({ title, design, color = design.color, image }: {
  title: string;
  design: Cover;
  color?: string;
  image?: string;
}) {
  const lightInk = contrastRatio(color, "#ffffff") >= 4.5;
  return (
    <span className={styles.book} aria-hidden="true">
      <span className={styles.face} style={{ "--cloth": color } as CSSProperties} data-ink={lightInk ? "light" : "dark"}>
        {image ? <img className={styles.photo} src={image} alt="" /> : (
          <span className={styles.frame}>
            <span className={styles.ornament}>✦</span>
            <span dir="auto" className={styles.coverTitle}>{title || "عنوان الكتاب"}</span>
            <img className={styles.picture} src={diaryImage(design.art)} alt="" />
          </span>
        )}
      </span>
    </span>
  );
}

function BookTile({ book, open }: { book: Book; open: () => void }) {
  const percentage = book.status === "completed" ? 100 : Math.min(100, Math.round(book.pagesRead * 100 / Math.max(1, book.totalPages)));
  return (
    <button className={styles.tile} onClick={open} aria-haspopup="dialog">
      <span className={styles.stage}>
        <BookCover title={book.title} design={designFor(book)} color={book.coverColor} image={book.coverImage} />
      </span>
      <span className={styles.meta}>
        <strong dir="auto" title={book.title}>{book.title}</strong>
        {book.author && <span className={styles.author} dir="auto">{book.author}</span>}
        <span className={styles.reading} data-status={book.status}>
          <span>{book.status === "completed" && <Check size={14} />}{statuses[book.status]}</span>
          <b dir="ltr">{percentage}%</b>
        </span>
        <span className={styles.track}><span style={{ width: percentage + "%" }} /></span>
        <span className={styles.pages}>{book.status === "completed" ? book.totalPages : book.pagesRead} من {book.totalPages} صفحة</span>
      </span>
    </button>
  );
}

export default function LibraryPage() {
  const { data } = useApp();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState<"shelf" | "list">("shelf");
  const books = data.books;
  const visible = books.filter(book => filter === "all" || book.status === filter);
  const completed = books.filter(book => book.status === "completed").length;

  return (
    <div className={styles.library}>
      <header className={styles.banner}>
        <img src={diaryImage("shelf")} alt="" fetchPriority="high" />
        <div>
          <h1>رفّ كتبي</h1>
          <p>{books.length ? `أنهيتِ ${completed} من ${books.length}` : "لكلّ كتاب مكان هنا"}</p>
          <button aria-haspopup="dialog" onClick={() => setEditor({ design: covers[books.length % covers.length] })}>
            <Plus size={18} /> كتاب جديد
          </button>
        </div>
      </header>

      {books.length === 0 ? (
        <section className={styles.empty}>
          <h2>اختاري غلاف كتابكِ الأول</h2>
          <p>اضغطي على الغلاف لإضافة كتاب، أو ارفعي صورته من جهازكِ.</p>
          <div className={styles.shelf}>
            {covers.map(design => (
              <button className={styles.tile} key={design.art} aria-label={`إضافة كتاب بغلاف ${design.name}`}
                aria-haspopup="dialog" onClick={() => setEditor({ design })}>
                <span className={styles.stage}>
                  <BookCover title={design.name} design={design} />
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <>
          <div className={styles.toolbar}>
            <label>
              <select aria-label="تصفية الكتب حسب حالة القراءة" value={filter} onChange={e => setFilter(e.target.value)}>
                <option value="all">كل الكتب ({books.length})</option>
                {Object.entries(statuses).map(([key, label]) => (
                  <option key={key} value={key}>{label} ({books.filter(b => b.status === key).length})</option>
                ))}
              </select>
              <ChevronDown size={16} />
            </label>
            <div role="group" aria-label="طريقة عرض الكتب">
              <button aria-label="عرض الرفوف" aria-pressed={view === "shelf"} onClick={() => setView("shelf")}><LayoutGrid size={19} /></button>
              <button aria-label="عرض القائمة" aria-pressed={view === "list"} onClick={() => setView("list")}><List size={21} /></button>
            </div>
          </div>
          {visible.length ? (
            <div className={styles[view]}>
              {visible.map(book => (
                <BookTile key={book.id} book={book} open={() => setEditor({ book, design: designFor(book) })} />
              ))}
            </div>
          ) : (
            <div className={styles.noResults}>
              <BookOpen size={30} />
              <p>لا توجد كتب بهذه الحالة.</p>
              <button onClick={() => setFilter("all")}>عرض كل الكتب</button>
            </div>
          )}
        </>
      )}

      <BottomSheet open={!!editor} onClose={() => setEditor(null)} title={editor?.book ? "تفاصيل الكتاب" : "إضافة كتاب"}>
        {editor && <BookEditor {...editor} close={() => setEditor(null)} saved={status => {
          if (filter !== "all" && status !== filter) setFilter("all");
          setEditor(null);
        }} />}
      </BottomSheet>
    </div>
  );
}

// Keep the locally stored cover small, even when selected from a phone camera.
async function readCover(file: File) {
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 480 / image.width, 720 / image.height);
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.85);
  } finally {
    image.close();
  }
}

function BookEditor({ book, design: initialDesign, close, saved }: Editor & {
  close: () => void;
  saved: (status: Book["status"]) => void;
}) {
  const { profile, upsertItem, removeItem, notify } = useApp();
  const [title, setTitle] = useState(book?.title ?? "");
  const [author, setAuthor] = useState(book?.author ?? "");
  const [total, setTotal] = useState(String(book?.totalPages ?? 250));
  const [pages, setPages] = useState(String(book?.pagesRead ?? 0));
  const [status, setStatus] = useState<Book["status"]>(book?.status ?? "want_to_read");
  const [notes, setNotes] = useState(book?.notes ?? "");
  const [design, setDesign] = useState(initialDesign);
  const [color, setColor] = useState(book?.coverColor ?? initialDesign.color);
  const [image, setImage] = useState(book?.coverImage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const read = status === "completed" ? Number(total) : Number(pages);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || loading) return;
    const now = new Date();
    const finalStatus = read === Number(total) ? "completed" : status;
    await upsertItem("books", {
      ...book,
      id: book?.id ?? uid(),
      userId: profile.id,
      title: title.trim(),
      author: author.trim(),
      category: book?.category ?? "general",
      coverColor: color,
      coverArt: design.art,
      coverImage: image,
      totalPages: Number(total),
      pagesRead: read,
      status: finalStatus,
      completionDate: finalStatus === "completed" ? book?.completionDate ?? toISODate(now, profile.timezone) : undefined,
      notes: notes.trim(),
      quotes: book?.quotes ?? [],
      createdAt: book?.createdAt ?? now.toISOString(),
      updatedAt: now.toISOString(),
    });
    saved(finalStatus);
    notify(book ? "حُفظت تعديلاتكِ." : "أُضيف الكتاب إلى مكتبتكِ.");
  }

  return (
    <form className={styles.editor} onSubmit={save}>
      <div className={styles.preview}>
        <BookCover title={title} design={design} color={color} image={image} />
        <div>
          <Field label="عنوان الكتاب"><Input required value={title} onChange={e => setTitle(e.target.value)} /></Field>
          <Field label="المؤلف"><Input value={author} onChange={e => setAuthor(e.target.value)} /></Field>
        </div>
      </div>
      <div className={styles.numbers}>
        <Field label="الصفحة الحالية">
          <Input type="number" inputMode="numeric" required min="0" max={total} value={status === "completed" ? total : pages}
            onChange={e => {
              const value = e.target.value;
              setPages(value);
              if (status === "completed" && value !== total) setStatus("reading");
              if (status === "want_to_read" && Number(value) > 0) setStatus("reading");
            }} />
        </Field>
        <Field label="عدد الصفحات"><Input type="number" inputMode="numeric" min="1" required value={total} onChange={e => setTotal(e.target.value)} /></Field>
      </div>
      <ProgressBar value={read * 100 / Math.max(1, Number(total))} label="نسبة القراءة" />
      <Field label="حالة القراءة">
        <Select value={status} onChange={e => {
          const next = e.target.value as Book["status"];
          if (next === "want_to_read" || (next !== "completed" && Number(pages) >= Number(total))) setPages("0");
          setStatus(next);
        }}>
          {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </Select>
      </Field>
      <fieldset disabled={loading}>
        <legend>تصميم الغلاف</legend>
        <div className={styles.options}>
          {covers.map(option => (
            <button key={option.art} type="button" aria-label={option.name} aria-pressed={!image && design.art === option.art}
              onClick={() => { setDesign(option); setColor(option.color); setImage(undefined); setError(""); }}>
              <img src={diaryImage(option.art)} alt="" />
            </button>
          ))}
          <input type="color" aria-label="لون الغلاف" value={color} onChange={e => { setColor(e.target.value); setImage(undefined); }} />
          <label>
            <ImagePlus size={21} />
            <input className="sr-only" type="file" accept="image/*" aria-label="رفع صورة الغلاف" onChange={async e => {
              const file = e.target.files?.[0];
              if (!file) return;
              e.target.value = "";
              setLoading(true);
              setError("");
              try { setImage(await readCover(file)); }
              catch { setError("تعذّرت قراءة الصورة. جرّبي صورة أخرى."); }
              finally { setLoading(false); }
            }} />
          </label>
        </div>
        {error && <p role="alert" className="text-danger text-sm">{error}</p>}
      </fieldset>
      <Field label="ملاحظات واقتباسات"><Textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)} /></Field>
      <div className={styles.buttons}>
        <Button type="submit" disabled={loading || !title.trim()} className="flex-1">
          <Check size={17} />{book ? "حفظ التعديلات" : "حفظ الكتاب"}
        </Button>
        {book && <button type="button" onClick={() => { removeItem("books", book.id, true); close(); }}>
          <Trash2 size={17} />حذف
        </button>}
      </div>
    </form>
  );
}
