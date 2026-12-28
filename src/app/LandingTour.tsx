"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { NotebookPaper } from "@/components/notebook/Notebook";
import { smallDrawings, Sticker } from "@/components/ui/DiaryArt";
import type { JournalPaper } from "@/types/models";
import styles from "./landingTour.module.css";

const screens = [
  {
    file: "home",
    title: "صفحة اليوم",
    alt: "صفحة اليوم وفيها أيام الأسبوع وقطط المزاج وأولويات اليوم",
    text: "اختاري أهم ثلاث مهام، وسجّلي مزاجكِ. من هنا تصلين إلى عاداتكِ ومواعيدكِ ومخطّطكِ اليومي.",
  },
  {
    file: "focus",
    title: "وقت للتركيز",
    alt: "مؤقّت جلسة تركيز مدّتها 25 دقيقة مع ساعة رملية بين الزهور",
    text: "اختاري مهمّة وابدئي جلسة من 25 دقيقة. بعدها خذي استراحة قصيرة أو حدّدي مدّة تناسبكِ.",
  },
  {
    file: "memories",
    title: "ألبوم الذكريات",
    alt: "صفحة ألبوم فيها صورة أرنب في حديقة مع تاريخ الذكرى وتعليق قصير",
    text: "أضيفي صورة من يومكِ، واكتبي حكايتها ومكانها. زيّنيها بملصق واحتفظي بها في ألبومكِ.",
  },
  {
    file: "spiritual",
    title: "روحانيّاتي",
    alt: "واجهة الروحانيات تعرض الصلاة القادمة وأيقونات الأذكار والمصحف والمسبحة",
    text: "راجعي موعد الصلاة القادمة حسب مدينتكِ، واقرئي أذكاركِ، وتابعي تقدّمكِ في ورد القرآن.",
  },
  {
    file: "stickers",
    title: "ملصقاتي",
    alt: "مجموعة ملصقات مرسومة بألوان مائية تشمل ورودًا وكتبًا وفناجين",
    text: "اختاري رسمة تعبّر عن حلمكِ وأضيفيها إلى لوحة الرؤية بجانب صوركِ وعباراتكِ المفضّلة.",
  },
];

function Screenshot({ index, eager = false }: { index: number; eager?: boolean }) {
  const screen = screens[index];
  return (
    <img
      src={`/tour/${screen.file}.webp`}
      alt={screen.alt}
      width={391}
      height={845}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      draggable={false}
    />
  );
}

export function HomeScreenshot() {
  return <Screenshot index={0} eager />;
}

const gallery = screens.slice(1);

export function ScreenTour({ onOpen }: { onOpen: (index: number) => void }) {
  const strip = useRef<HTMLDivElement>(null);
  const [current, select] = useState(0);
  function move(index: number) {
    const target = strip.current?.children[index];
    target?.scrollIntoView({ block: "nearest", inline: "center" });
  }
  return (
    <section id="features" aria-labelledby="tour-title" className={styles.tour}>
      <h2 id="tour-title">
        <Sticker name="bow" />
        جولة داخل المفكّرة
      </h2>
      <p className={styles.lead}>لقطات من التطبيق ببيانات تجريبية. اضغطي على أيّ صورة لتكبيرها.</p>
      <div
        className={styles.strip}
        ref={strip}
        onScroll={(e) => {
          const track = e.currentTarget;
          const bounds = track.getBoundingClientRect();
          const center = bounds.left + bounds.width / 2;
          const index = Array.from(track.children).findIndex((item) => {
            const rect = item.getBoundingClientRect();
            return rect.left <= center && rect.right >= center;
          });
          if (index >= 0) select(index);
        }}
      >
        {gallery.map((screen, index) => (
          <figure key={screen.file}>
            <button
              className={styles.print}
              aria-label={`تكبير لقطة ${screen.title}`}
              aria-haspopup="dialog"
              onClick={() => onOpen(index + 1)}
            >
              <Screenshot index={index + 1} />
              <span>
                <ZoomIn size={19} />
              </span>
            </button>
            <figcaption>
              <h3>{screen.title}</h3>
              <p>{screen.text}</p>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className={styles.scrollButtons}>
        <button aria-label="اللقطة السابقة" disabled={current === 0} onClick={() => move(current - 1)}>
          <ChevronRight />
        </button>
        <span aria-live="polite">
          {current + 1} من {gallery.length}
        </span>
        <button
          aria-label="اللقطة التالية"
          disabled={current === gallery.length - 1}
          onClick={() => move(current + 1)}
        >
          <ChevronLeft />
        </button>
      </div>
    </section>
  );
}

export function ScreenshotViewer({ initial, close }: { initial: number; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(initial);
  const start = useRef<{ x: number; y: number } | null>(null);
  const slide = screens[index];
  function turn(direction: number) {
    setIndex((i) => (i + direction + screens.length) % screens.length);
  }
  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={styles.viewer}
      aria-labelledby="shot-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          turn(e.key === "ArrowLeft" ? 1 : -1);
        }
      }}
    >
      <div className={styles.lightbox}>
        <div className={styles.lightbar}>
          <button aria-label="إغلاق المعاينة" onClick={close}>
            <X />
          </button>
          <h3 id="shot-title" aria-live="polite">
            {slide.title}
          </h3>
          <span dir="ltr">
            {index + 1} / {screens.length}
          </span>
        </div>
        <div
          className={styles.enlarged}
          onTouchStart={(e) => {
            const point = e.touches[0];
            start.current = e.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
          }}
          onTouchCancel={() => {
            start.current = null;
          }}
          onTouchEnd={(e) => {
            const from = start.current;
            start.current = null;
            if (!from || (window.visualViewport?.scale ?? 1) > 1) return;
            const point = e.changedTouches[0];
            const dx = point.clientX - from.x;
            if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(point.clientY - from.y)) turn(dx > 0 ? 1 : -1);
          }}
        >
          <Screenshot index={index} eager />
        </div>
        <div className={styles.lightbar}>
          <button onClick={() => turn(-1)}>
            <ChevronRight size={20} /> السابقة
          </button>
          <button onClick={() => turn(1)}>
            التالية <ChevronLeft size={20} />
          </button>
        </div>
      </div>
    </dialog>
  );
}

const papers: Record<JournalPaper, string> = { ruled: "مسطّر", dotted: "منقّط", plain: "سادة" };
const decorations = [
  "classic/cup",
  "classic/tulip",
  "classic/lavender",
  "classic/crescent",
  "classic/stamp",
] as const;

export function JournalSample() {
  const [paper, setPaper] = useState<JournalPaper>("ruled");
  const [sticker, setSticker] = useState<(typeof decorations)[number]>(decorations[0]);
  return (
    <section id="journal" className={styles.journal} aria-labelledby="journal-title">
      <div className={styles.explain}>
        <h2 id="journal-title">دفتر يوميّات على ذوقكِ</h2>
        <p>
          اكتبي عن يومكِ أو اختاري سؤالًا يساعدكِ على البداية. بعد الحفظ، قلّبي الصفحات كدفتر حقيقي وارجعي لأيّ
          ذكرى من الفهرس.
        </p>
        <fieldset>
          <legend>جرّبي تغيير الورق</legend>
          <div className={styles.papers}>
            {(Object.keys(papers) as JournalPaper[]).map((key) => (
              <button key={key} aria-pressed={paper === key} onClick={() => setPaper(key)}>
                {papers[key]}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>اختاري ملصق الصفحة</legend>
          <div className={styles.decorations}>
            {decorations.map((key) => (
              <button
                key={key}
                aria-pressed={key === sticker}
                aria-label={smallDrawings[key]}
                onClick={() => setSticker(key)}
              >
                <Sticker name={key} />
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className={styles.sample} role="group" aria-label="معاينة صفحة يوميّات">
        <NotebookPaper
          paper={paper}
          sticker={sticker}
          label="ذكرى سعيدة"
          date="الجمعة، 1 جانفي 2027"
          title="أوّل صباح في السنة"
          footer={<span>❧ &nbsp; 1 &nbsp; ❧</span>}
        >
          <p>صحيت اليوم على ريحة القهوة. فتحت الشباك، ولقيت أوّل وردة في شرفتي تفتّحت.</p>
          <p>صوّرتها قبل ما تبرد قهوتي، وكتبت أوّل أمنية في دفتري…</p>
          <p>هذا العام، نحبّ نعطي وقت أكثر للحاجات اللي تفرّحني ♡</p>
        </NotebookPaper>
      </div>
    </section>
  );
}
