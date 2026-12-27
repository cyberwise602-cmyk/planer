"use client";
import {useLabel} from "@/i18n/labels";
import { notebooks } from "@/lib/domain/notebooks";

import React from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { diaryImage, Sticker as DiarySticker } from "@/components/ui/DiaryArt";
import { MODULE_CATALOG } from "@/lib/constants";
import { normalizeArabic } from "@/lib/domain/dates";
import { DirectoryArt, type ArtName } from "./DirectoryArt";
import styles from "./directory.module.css";

const periods = [
  { href: "/planner/daily", label: "يومي", scene: "desk" },
  { href: "/planner/weekly", label: "أسبوعي", scene: "morning" },
  { href: "/planner/monthly", label: "شهري", scene: "garden" },
  { href: "/planner/quarterly", label: "ربع سنوي", scene: "summit" },
  { href: "/planner/yearly", label: "سنوي", scene: "wishes" },
];

const featured = [
  { href: "/my-year", title: "غلافي وبينغو العام", art: "bow" },
  { href: "/collections", title: "دفاتري الشخصية", art: "books" },
  { href: "/ritual", title: "روتين الصباح والمساء", art: "tea" },
  { href: "/health/self-care", title: "العناية والجمال", art: "lotion" },
  { href: "/spiritual", title: "الروحانيات والأذكار", art: "lantern" },
  { href: "/finance/envelopes", title: "أظرف المصروف", art: "letter" },
  { href: "/achievements", title: "جرّة الإنجازات", art: "trophy" },
  { href: "/shopping", title: "قائمة التسوّق", art: "basket" },
] as const;

const quickTools = [
  { href: "/countdowns", label: "العدّ التنازلي وعطل 2027", art: "countdown" },
  { href: "/spiritual/prayers", label: "مواقيت الصلاة والأذان", art: "mat" },
  { href: "/spiritual/adhkar", label: "الأذكار (صباح، مساء، نوم)", art: "quran" },
  { href: "/spiritual/tasbih", label: "المسبحة الرقمية", art: "beads" },
  { href: "/reminders", label: "التذكيرات", art: "alarm" },
  { href: "/documents", label: "الوثائق والتجديدات", art: "certificate" },
  { href: "/settings/themes", label: "الألوان والغروب التلقائي", art: "palette" },
] as const;

const chapters = [
  ["التخطيط والإنجاز", ["tasks", "habits", "projects", "focus"]],
  ["الروحانيات", ["spiritual", "ramadan"]],
  ["الكتابة والمشاعر", ["journal", "mood_garden", "gratitude", "notes"]],
  ["صحّتي وعافيتي", ["health", "self_care", "cycle", "dates_with_myself"]],
  ["المال والميزانية", ["finance"]],
  ["الإبداع والذكريات", ["vision_board", "achievements", "memories", "future_letters", "stickers"]],
  ["المعرفة والتحديات", ["library", "learning", "challenges", "templates"]],
  ["المراجعة والذكاء", ["reviews", "analytics", "ai", "wrapped"]],
] as const;

const moduleArt: Record<(typeof chapters)[number][1][number], ArtName> = {
  tasks: "planner",
  habits: "berries",
  projects: "folder",
  focus: "hourglass",
  spiritual: "mosque",
  ramadan: "lantern",
  journal: "journal",
  mood_garden: "happy",
  gratitude: "grateful",
  notes: "ink",
  health: "shoes",
  self_care: "lotion",
  cycle: "calendar",
  dates_with_myself: "tea",
  finance: "purse",
  vision_board: "snapshots",
  achievements: "trophy",
  memories: "camera",
  future_letters: "letter",
  stickers: "bow",
  library: "books",
  learning: "graduation",
  challenges: "target",
  templates: "templates",
  reviews: "reviews",
  analytics: "chart",
  ai: "assistant",
  wrapped: "present",
};

const footerLinks = [
  { href: "/settings", label: "الإعدادات والأقسام", art: "settings" },
  { href: "/settings/privacy", label: "الخصوصية", art: "privacy" },
  { href: "/help", label: "المساعدة", art: "help" },
  { href: "/admin", label: "لوحة الإدارة", art: "admin" },
] as const;

function DirectoryLink({ href, label, art }: {
  href: string;
  label: string;
  art: ArtName;
}) {
  return (
    <Link href={href}>
      <span className={styles.icon}><DirectoryArt name={art} /></span>
      {label}
    </Link>
  );
}

export default function MorePage() {
  const tr=useLabel();
  const { preferences, profile } = useApp();
  const [term, setTerm] = React.useState("");
  const query = normalizeArabic(term);
  const matches = (text: string) => normalizeArabic(text).includes(query);
  const cards = featured.filter((card) => matches(card.title+" "+tr(card.title)));
  const tools = quickTools.filter((tool) => matches(tool.label));
  const groups = chapters.map(([title, keys]) => ({
    title,
    links: keys
      .map((key) => ({ ...MODULE_CATALOG.find((m) => m.key === key)!, art: moduleArt[key] }))
      .filter((m) => preferences.enabledModules[m.key] && matches([title, m.ar, m.en, m.fr].join(" "))),
  })).filter((group) => group.links.length > 0);

  return (
    <div className={`directory-page ${styles.directory}`}>
      <header className={styles.header}>
        <h1><DiarySticker name="books" />{tr("أقسام مفكّرتي")}</h1>
        <Link href="/settings" aria-label="الإعدادات"><DirectoryArt name="settings" /></Link>
      </header>

      <label className={styles.search}>
        <Search size={19} aria-hidden />
        <input
          type="search"
          aria-label="ابحث في الأقسام"
          placeholder={tr("ابحثي عن قسم…")}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </label>

      {!query && (
        <nav className={styles.periods} aria-label="المخطّط">
          {periods.map(({ href, label, scene }) => (
            <Link key={href} href={href}>
              <img src={diaryImage(scene)} width={48} height={48} alt="" draggable={false} />
              <span>{tr(label)}{href === "/planner/yearly" && <span className={styles.year}> {profile.activeYear}</span>}</span>
            </Link>
          ))}
        </nav>
      )}

      {query&&<div className="flex gap-3 flex-wrap">{notebooks.filter(b=>matches([b.title,b.subject,...b.fields].join(" "))).map(b=><Link key={b.id} className="index-link" href={"/collections?book="+b.id}><DiarySticker className="size-9" name={b.art}/>{tr(b.title)}</Link>)}</div>}
      {cards.length > 0 && (
        <nav className={styles.gallery} aria-label="أقسام مختارة">
          {cards.map(({ href, art, title }) => (
            <Link key={href} href={href}>
              <DiarySticker name={art} />
              <span>{tr(title)}</span>
            </Link>
          ))}
        </nav>
      )}

      {tools.length > 0 && (
        <section className={styles.tools}>
          <h2>{tr("أدوات يومية")}</h2>
          <div className={styles.list}>
            {tools.map((tool) => <DirectoryLink key={tool.href} {...tool} />)}
          </div>
        </section>
      )}

      {groups.length > 0 && (
        <div className={styles.groups}>
          {groups.map(({ title, links }) => (
            <section key={title}>
              <h2>{tr(title)}</h2>
              <div className={styles.list}>
                {links.map((m) => (
                  <DirectoryLink key={m.key} href={m.href} art={m.art} label={m[profile.preferredLanguage]} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {!notebooks.some(b=>matches([b.title,b.subject,...b.fields].join(" "))) && !cards.length && !tools.length && !groups.length && (
        <div className={styles.empty}>
          <p role="status">لم نجد قسمًا بهذا الاسم.</p>
          <button type="button" onClick={() => setTerm("")}>عرض كل الأقسام</button>
        </div>
      )}

      <footer className={styles.list}>
        {footerLinks.map((link) => <DirectoryLink key={link.href} {...link} />)}
      </footer>
    </div>
  );
}
