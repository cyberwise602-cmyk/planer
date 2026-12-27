"use client";

import React from "react";
import { IllustratedAchievementJar } from "@/components/ui/EditorialArt";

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
