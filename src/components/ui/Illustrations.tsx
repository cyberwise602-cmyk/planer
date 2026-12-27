"use client";

import React from "react";
import { BotanicalMoodFlower, IllustratedAchievementJar } from "@/components/ui/EditorialArt";

export function BotanicalMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="var(--primary)" />
      <path
        d="M20 8C14.5 13 11.8 18.8 12.2 24.4C12.5 28 15.8 30.8 20 30.8C24.2 30.8 27.5 28 27.8 24.4C28.2 18.8 25.5 13 20 8Z"
        fill="var(--primary-text)"
      />
      <path d="M20 13.5V29.5" stroke="var(--primary)" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M20 20L15.6 17.2M20 24L24.5 21.2" stroke="var(--primary)" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="28.5" cy="11.5" r="2.5" fill="var(--accent)" />
    </svg>
  );
}

export function AchievementJarSVG({
  colors,
  animateLatest,
}: {
  colors: string[];
  animateLatest?: boolean;
}) {
  return <IllustratedAchievementJar colors={colors} animateLatest={animateLatest} />;
}

export const ORIGINAL_STICKERS: {
  key: string;
  category: string;
  labelAr: string;
  labelEn: string;
  color: string;
  svg: React.ReactNode;
}[] = [
  {
    key: "leaf",
    category: "botanical",
    labelAr: "غصن زيتون",
    labelEn: "Olive Branch",
    color: "#3E6250",
    svg: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none">
        <path d="M12 40C20 28 28 18 36 8" stroke="#3E6250" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M20 28C12 26 10 20 11 15C18 16 22 21 20 28Z" fill="#3E6250" fillOpacity="0.3" stroke="#3E6250" strokeWidth="1.2" />
        <path d="M27 22C34 23 39 18 40 12C33 11 28 15 27 22Z" fill="#B69148" fillOpacity="0.38" stroke="#3E6250" strokeWidth="1.1" />
      </svg>
    ),
  },
  {
    key: "bloom",
    category: "flowers",
    labelAr: "زهرة لوتس",
    labelEn: "Lotus",
    color: "#9F5E6B",
    svg: <BotanicalMoodFlower moodKey="calm" color="#9F5E6B" filled size={40} />,
  },
  {
    key: "tulip",
    category: "flowers",
    labelAr: "توليب ذهبي",
    labelEn: "Golden Tulip",
    color: "#B69148",
    svg: <BotanicalMoodFlower moodKey="grateful" color="#B69148" filled size={40} />,
  },
  {
    key: "lavender",
    category: "flowers",
    labelAr: "خزامى",
    labelEn: "Lavender",
    color: "#6B5878",
    svg: <BotanicalMoodFlower moodKey="anxious" color="#6B5878" filled size={40} />,
  },
  {
    key: "crescent",
    category: "ramadan",
    labelAr: "هلال",
    labelEn: "Crescent",
    color: "#1E4D40",
    svg: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none">
        <path d="M30 8a17 17 0 1 0 10 30A13 13 0 1 1 30 8Z" fill="#1E4D40" fillOpacity="0.88" />
        <path d="M35 12l1.6 3.4 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5Z" fill="#B69148" />
      </svg>
    ),
  },
  {
    key: "lantern",
    category: "ramadan",
    labelAr: "فانوس",
    labelEn: "Lantern",
    color: "#B69148",
    svg: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none">
        <path d="M24 5v5M16 14h16l3 18-11 9-11-9 3-18Z" fill="#B69148" fillOpacity="0.2" stroke="#1E4D40" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="24" cy="24" r="4" fill="#E8C988" />
      </svg>
    ),
  },
  {
    key: "stamp",
    category: "celebration",
    labelAr: "ختم شمعي",
    labelEn: "Wax Seal",
    color: "#A65C43",
    svg: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none">
        <circle cx="24" cy="24" r="16" fill="#A65C43" fillOpacity="0.88" />
        <circle cx="24" cy="24" r="11" stroke="#F7F3EC" strokeOpacity="0.55" strokeWidth="1.2" />
        <path d="M24 17l2 5 5 .5-3.8 3.2 1.2 5L24 28l-4.4 2.7 1.2-5-3.8-3.2 5-.5 2-5Z" fill="#F7F3EC" />
      </svg>
    ),
  },
  {
    key: "book",
    category: "books",
    labelAr: "دفتر مفتوح",
    labelEn: "Open Journal",
    color: "#2C4E68",
    svg: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none">
        <path d="M6 12h14a4 4 0 0 1 4 4v22a3 3 0 0 0-3-3H6V12ZM42 12H28a4 4 0 0 0-4 4v22a3 3 0 0 1 3-3h15V12Z" fill="#2C4E68" fillOpacity="0.16" stroke="#2C4E68" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    key: "cup",
    category: "self-care",
    labelAr: "فنجان دافئ",
    labelEn: "Warm Cup",
    color: "#A65C43",
    svg: (
      <svg viewBox="0 0 48 48" className="h-10 w-10" fill="none">
        <path d="M10 19h22v12a9 9 0 0 1-9 9h-4a9 9 0 0 1-9-9V19Z" fill="#A65C43" fillOpacity="0.78" />
        <path d="M32 22h4a4 4 0 0 1 0 8h-4" stroke="#A65C43" strokeWidth="2" strokeLinecap="round" />
        <path d="M17 12c0 2 2 2 2 4M24 11c0 2 2 2 2 4" stroke="#B69148" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
];
