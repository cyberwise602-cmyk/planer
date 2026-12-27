"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen, Check, ChevronLeft, ChevronRight, HandHeart, List, Minus,
  Moon, MoonStar, Plus, RotateCcw, Sun, Sunrise, Undo2,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button } from "@/components/ui/Primitives";
import { diaryImage, Sticker } from "@/components/ui/DiaryArt";
import { GeometricRosette } from "@/components/ui/EditorialArt";
import { triggerCelebration } from "@/components/ui/CelebrationHost";
import { VERIFIED_ADHKAR, type VerifiedAdhkarCategory, type VerifiedDhikr } from "@/lib/domain/quran";
import { getHijriDate, toISODate } from "@/lib/domain/dates";
import styles from "./adhkar.module.css";

const CATEGORIES = [
  { key: "morning", label: "الصباح", icon: Sun, scene: "dusk" },
  { key: "evening", label: "المساء", icon: MoonStar, scene: "evening" },
  { key: "after_prayer", label: "بعد الصلاة", icon: HandHeart, scene: "dusk" },
  { key: "sleep", label: "النوم", icon: Moon, scene: "bedroom" },
  { key: "daily", label: "اليوم", icon: Sunrise, scene: "morning" },
] as const;

function initialCategory(timeZone: string): VerifiedAdhkarCategory {
  const hour = Number(new Intl.DateTimeFormat("en-GB", {
    hour: "numeric", hourCycle: "h23", timeZone,
  }).format(new Date()));
  return hour >= 21 ? "sleep" : hour >= 15 ? "evening" : "morning";
}

export default function AdhkarPage() {
  const { profile, data, upsertItem, notify } = useApp();
  const today = toISODate(new Date(), profile.timezone);
  const [category, setCategory] = useState(() => initialCategory(profile.timezone));
  const [selected, setSelected] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [fontSize, setFontSize] = useState(22);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const reader = useRef<HTMLDivElement>(null);

  const active = CATEGORIES.find(c => c.key === category)!;
  const progress = useMemo(() => new Map(
    data.adhkarProgress
      .filter(p => p.entryDate === today && p.category === category)
      .map(p => [p.dhikrKey, p])
  ), [data.adhkarProgress, today, category]);

  const items = VERIFIED_ADHKAR.filter(d => d.category === category).map((dhikr, index) => {
    const count = progress.get(dhikr.key)?.completedCount ?? 0;
    return { dhikr, index, count, done: count >= dhikr.target };
  });
  const completed = items.filter(item => item.done).length;
  const finished = completed === items.length;
  const firstUnread = items.find(item => !item.done);
  const current = items.find(item => item.dhikr.key === selected) ?? firstUnread ?? items[0];

  function goTo(index: number) {
    setSelected(items[index].dhikr.key);
    const panel = reader.current;
    if (panel && panel.getBoundingClientRect().top < 0) {
      panel.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }

  async function changeCount(dhikr: VerifiedDhikr, delta: 1 | -1) {
    const existing = progress.get(dhikr.key);
    const next = (existing?.completedCount ?? 0) + delta;
    if (resetting || next < 0 || next > dhikr.target) return;
    // Keep the verse in place when its last repetition is counted.
    setSelected(dhikr.key);
    const justFinished = next === dhikr.target;
    if (delta > 0) navigator.vibrate?.(justFinished ? [22, 35, 22] : 12);
    if (justFinished) triggerCelebration();
    const now = new Date().toISOString();
    await upsertItem("adhkarProgress", {
      id: existing?.id ?? `adh-${today}-${category}-${dhikr.key}`,
      userId: profile.id,
      entryDate: today,
      category,
      dhikrKey: dhikr.key,
      completedCount: next,
      targetCount: dhikr.target,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
  }

  async function resetCategory() {
    if (resetting) return;
    setResetting(true);
    try {
      const updatedAt = new Date().toISOString();
      for (const { dhikr } of items) {
        const entry = progress.get(dhikr.key);
        if (entry && entry.completedCount > 0) {
          await upsertItem("adhkarProgress", { ...entry, completedCount: 0, updatedAt });
        }
      }
      setSelected(null);
      setConfirmReset(false);
      notify(`تم تصفير عدّادات أذكار ${active.label}.`);
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.links}>
        <Link href="/spiritual"><ChevronRight size={16} className="ltr:rotate-180" /> الروحانيات</Link>
        <Link href="/spiritual/tasbih"><Sticker name="beads" className="size-8" /> المسبحة الرقمية</Link>
      </div>

      <header className={styles.cover}>
        <img src={diaryImage(active.scene)} alt="" />
        <div>
          <time dateTime={today}>{getHijriDate(today, "ar", profile.hijriOffsetDays)}</time>
          <h1>أذكار {active.label}</h1>
          <p aria-live="polite">{finished ? "اكتمل الورد، تقبّل الله" : `أتممتِ ${completed} من ${items.length}`}</p>
          <progress value={completed} max={items.length} aria-label={`تقدّم أذكار ${active.label}`} />
        </div>
      </header>

      <div className={styles.categories} role="group" aria-label="أقسام الأذكار">
        {CATEGORIES.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === category}
            onClick={() => {
              if (key !== category) {
                setCategory(key);
                setSelected(null);
              }
            }}
          >
            <Icon size={20} aria-hidden />
            {label}
          </button>
        ))}
      </div>

      <div className={styles.tools}>
        <button type="button" onClick={() => setShowAll(!showAll)}>
          {showAll ? <BookOpen size={17} /> : <List size={17} />}
          {showAll ? "ذكر واحد" : "عرض الكل"}
        </button>
        <div role="group" aria-label="حجم خط الأذكار">
          <button type="button" aria-label="تصغير الخط" disabled={fontSize <= 18} onClick={() => setFontSize(fontSize - 2)}><Minus size={16} /></button>
          <span aria-hidden="true">ع</span>
          <button type="button" aria-label="تكبير الخط" disabled={fontSize >= 30} onClick={() => setFontSize(fontSize + 2)}><Plus size={16} /></button>
        </div>
        <button type="button" disabled={!items.some(item => item.count > 0)} onClick={() => setConfirmReset(true)}>
          <RotateCcw size={15} /> تصفير
        </button>
      </div>

      <div className={styles.reader} ref={reader} style={{ "--dhikr-size": `${fontSize / 16}rem` } as React.CSSProperties}>
        {(showAll ? items : [current]).map(({ dhikr, index, count, done }) => (
          <article key={dhikr.key} className={styles.card} data-done={done} dir="rtl" lang="ar">
            <div className={styles.title}>
              <span>{index + 1}</span>
              <h2 aria-live={showAll ? "off" : "polite"}>{dhikr.titleAr}</h2>
              <GeometricRosette className="size-10" />
            </div>
            <p className={styles.text}>{dhikr.textAr}</p>
            <p className={styles.reference}>{dhikr.reference}</p>

            <div className={styles.controls}>
              <button
                type="button"
                className={styles.counter}
                disabled={done}
                onClick={() => changeCount(dhikr, 1)}
                aria-label={`${done ? "اكتمل" : "عدّ تكرار"} ${dhikr.titleAr}، ${count} من ${dhikr.target}`}
              >
                <span className={styles.ring} style={{ "--fill": `${100 * count / dhikr.target}%` } as React.CSSProperties}>
                  {done ? <Check size={19} /> : <Plus size={19} />}
                </span>
                <span>{done ? "تقبّل الله" : "اضغطي للعدّ"}</span>
                <bdi dir="ltr" aria-live="polite">{count} / {dhikr.target}</bdi>
              </button>
              <button
                type="button"
                className={styles.undo}
                disabled={!count}
                aria-label={`التراجع عن تكرار واحد من ${dhikr.titleAr}`}
                title="التراجع عن تكرار واحد"
                onClick={() => changeCount(dhikr, -1)}
              >
                <Undo2 size={18} />
              </button>
            </div>
          </article>
        ))}

        {!showAll && (
          <nav className={styles.navigation} aria-label="التنقل بين الأذكار">
            <button type="button" disabled={current.index === 0} onClick={() => goTo(current.index - 1)}>
              <ChevronRight size={17} className="ltr:rotate-180" /> السابق
            </button>
            <span>{current.index + 1} من {items.length}</span>
            {current.index === items.length - 1 && firstUnread && firstUnread !== current ? (
              <button type="button" onClick={() => goTo(firstUnread.index)}>المتبقّي <ChevronLeft size={17} className="ltr:rotate-180" /></button>
            ) : (
              <button type="button" disabled={current.index === items.length - 1} onClick={() => goTo(current.index + 1)}>
                التالي <ChevronLeft size={17} className="ltr:rotate-180" />
              </button>
            )}
          </nav>
        )}
      </div>

      <BottomSheet open={confirmReset} onClose={() => !resetting && setConfirmReset(false)} title={`تصفير أذكار ${active.label}`}>
        <p className="mb-5 text-sm leading-relaxed">هل تريدين إعادة عدّادات هذا القسم إلى الصفر لهذا اليوم؟ ستبقى عدّادات الأقسام الأخرى كما هي.</p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" disabled={resetting} onClick={() => setConfirmReset(false)}>إلغاء</Button>
          <Button variant="danger" disabled={resetting} onClick={resetCategory}>تأكيد التصفير</Button>
        </div>
      </BottomSheet>
    </div>
  );
}
