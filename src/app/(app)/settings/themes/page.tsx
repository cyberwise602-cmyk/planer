"use client";

import React, { useState } from "react";
import { Check, Crown, Heart, Monitor, Moon, Palette, Sparkles, Sun, Sunset } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { diaryImage, Sticker, type StickerName } from "@/components/ui/DiaryArt";
import { PageHeader, Tabs } from "@/components/ui/Primitives";
import { FONT_OPTIONS, PLANNER_COVERS, THEMES, type ThemePalette } from "@/lib/themes";
import type { CustomThemeConfig, ThemeId } from "@/types/models";
import styles from "./themes.module.css";

const tabs = [
  { key: "colors", label: "الألوان" },
  { key: "type", label: "الخط والبطاقات" },
  { key: "covers", label: "الأغلفة" },
];

const modes = [
  { id: "light", label: "فاتح", icon: Sun },
  { id: "dark", label: "داكن", icon: Moon },
  { id: "sunset", label: "الغروب", icon: Sunset },
  { id: "system", label: "الجهاز", icon: Monitor },
] as const;

const cards = [
  { id: "soft", label: "ناعم" },
  { id: "bordered", label: "بإطار" },
  { id: "flat", label: "مسطّح" },
  { id: "elevated", label: "بارز" },
] as const;

const stickers: Record<ThemeId, StickerName> = {
  botanical: "basket", "soft-pink": "bow", "luxury-cream-gold": "tea",
  lavender: "calm", "minimal-mono": "camera", "islamic-geometric": "lantern",
  "midnight-dark": "moon", "ocean-blue": "bottle", "warm-terracotta": "suitcase",
  custom: "ink",
};

const coverScenes: Record<string, string> = {
  "botanical-leaf": "garden", "cream-linen": "morning", "midnight-stars": "evening",
  "soft-rose": "desk", "terracotta-warm": "sand", "crescent-emerald": "dusk",
};

const colorFields = [
  ["primary", "اللون الأساسي"], ["secondary", "اللون الثانوي"],
  ["accent", "اللمسات"], ["background", "الخلفية"],
  ["surface", "البطاقات"], ["text", "النص"], ["mutedText", "النص الفرعي"],
] satisfies [keyof CustomThemeConfig, string][];

function Notebook({ cover, year }: { cover: typeof PLANNER_COVERS[number]; year: number }) {
  return (
    <span className={styles.book} style={{ background: cover.bg }} aria-hidden="true">
      <img src={diaryImage(coverScenes[cover.id])} alt="" draggable={false} />
      <b>{year}</b>
    </span>
  );
}

function Selected() {
  return <span className={styles.check} aria-hidden="true"><Check size={13} strokeWidth={3} /></span>;
}

function PaletteSample({ theme }: { theme: ThemePalette }) {
  const variants = (key: keyof ThemePalette["light"]) => ({
    "--day": theme.light[key], "--night": theme.dark[key],
  } as React.CSSProperties);

  return (
    <span className={styles.sample} style={variants("surfaceAlt")} aria-hidden="true">
      <Sticker name={stickers[theme.id]} />
      <span className={styles.dots}>
        {(["primary", "secondary", "accent", "bg"] as const).map(key => (
          <i key={key} style={variants(key)} />
        ))}
      </span>
    </span>
  );
}

function ColorOptions() {
  const { preferences, updatePreferences } = useApp();
  const { colorMode, themeId, customTheme } = preferences;
  const customPanel = React.useRef<HTMLDivElement>(null);

  return (
    <>
      <section>
        <h2>الإضاءة</h2>
        <div className={styles.modes}>
          {modes.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={colorMode === id}
              onClick={() => updatePreferences({ colorMode: id })}>
              <Icon size={19} aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        {colorMode === "sunset" && <p>الوضع الداكن من المغرب حتى الفجر حسب موقعكِ.</p>}
        {colorMode === "system" && <p>تتبع المفكّرة إعداد الإضاءة في جهازكِ.</p>}
      </section>

      <section>
        <h2>لوحات الألوان</h2>
        <div className={styles.palettes}>
          {Object.values(THEMES).map(theme => {
            const active = themeId === theme.id;
            return (
              <button key={theme.id} type="button" aria-pressed={active}
                onClick={() => updatePreferences({ themeId: theme.id })}>
                <PaletteSample theme={theme} />
                {active ? <Selected /> : theme.isPremium ? <Crown className={styles.crown} size={15} aria-label="مميّز" /> : null}
                <span>{theme.nameAr.split(" (")[0]}</span>
              </button>
            );
          })}
        </div>

        <div className={styles.custom} ref={customPanel}>
          <button type="button" aria-pressed={themeId === "custom"} onClick={() => {
            updatePreferences({ themeId: "custom" });
            requestAnimationFrame(() => customPanel.current?.scrollIntoView({ block: "nearest" }));
          }}>
            <Palette size={20} aria-hidden="true" />
            ألواني الخاصة
            <span className={styles.dots} aria-hidden="true">
              {[customTheme.primary, customTheme.secondary, customTheme.accent, customTheme.background].map((color, i) =>
                <i key={i} style={{ background: color }} />)}
            </span>
            {themeId === "custom" && <Selected />}
          </button>
          {themeId === "custom" && (
            <>
              <div className={styles.fields}>
                {colorFields.map(([key, label]) => (
                  <label key={key}>
                    <input type="color" value={customTheme[key]} onChange={e =>
                      updatePreferences({ customTheme: { ...customTheme, [key]: e.target.value } })} />
                    {label}
                  </label>
                ))}
              </div>
              <p>قد تتغيّر بعض الدرجات قليلًا لتبقى الكتابة واضحة.</p>
            </>
          )}
        </div>
      </section>
    </>
  );
}

function TypeOptions() {
  const { preferences, updatePreferences } = useApp();
  return (
    <>
      <section>
        <h2>الخط العربي</h2>
        <div className={styles.fonts}>
          {FONT_OPTIONS.map(font => {
            const active = preferences.fontFamily === font.id;
            return (
              <button key={font.id} type="button" aria-pressed={active} onClick={() => updatePreferences({ fontFamily: font.id })}>
                {active && <Selected />}
                <span style={{ fontFamily: font.cssVar + ", var(--app-font)" }}>يومٌ جميل</span>
                <bdi dir="ltr">{font.labelAr}</bdi>
              </button>
            );
          })}
        </div>
      </section>
      <section>
        <h2>نمط البطاقات</h2>
        <div className={styles.cards}>
          {cards.map(({ id, label }) => (
            <button type="button" key={id} aria-pressed={preferences.cardStyle === id}
              onClick={() => updatePreferences({ cardStyle: id })}>
              <span className={styles.paper} data-style={id} aria-hidden="true">
                <Heart size={14} fill="currentColor" /><i />
              </span>
              {label}
            </button>
          ))}
        </div>
      </section>
    </>
  );
}

export default function ThemesSettingsPage() {
  const { preferences, profile, updatePreferences } = useApp();
  const [tab, setTab] = useState("colors");
  const cover = PLANNER_COVERS.find(c => c.id === preferences.plannerCover) ?? PLANNER_COVERS[0];
  const theme = preferences.themeId === "custom" ? "ألواني الخاصة" : THEMES[preferences.themeId]?.nameAr;
  const font = FONT_OPTIONS.find(f => f.id === preferences.fontFamily);

  return (
    <div className={styles.appearance}>
      <PageHeader title="مظهر مفكّرتي" subtitle="جرّبي ما تحبّين، تُحفظ اختياراتكِ تلقائيًا." backHref="/settings" />

      <div className={styles.preview}>
        <div className={styles.note}>
          <small><Sparkles size={15} aria-hidden="true" />معاينة</small>
          <strong aria-live="polite"><bdi>{tab === "covers" ? cover.labelAr : tab === "type" ? font?.labelEn : theme}</bdi></strong>
          <div className={styles.paper} data-style={preferences.cardStyle}>
            <Heart size={16} fill="currentColor" aria-hidden="true" /> وقتٌ لنفسي
          </div>
        </div>
        <div className={styles.keepsake}>
          <Notebook cover={cover} year={profile.activeYear} />
          <Sticker name="bow" />
        </div>
      </div>

      <Tabs className="justify-evenly gap-2" items={tabs} active={tab} onChange={setTab} />
      {tab === "colors" && <ColorOptions />}
      {tab === "type" && <TypeOptions />}
      {tab === "covers" && (
        <section>
          <h2>غلاف مفكّرتي</h2>
          <div className={styles.covers}>
            {PLANNER_COVERS.map(item => (
              <button key={item.id} type="button" aria-pressed={cover.id === item.id}
                onClick={() => updatePreferences({ plannerCover: item.id })}>
                <Notebook cover={item} year={profile.activeYear} />
                {cover.id === item.id && <Selected />}
                {item.labelAr}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
