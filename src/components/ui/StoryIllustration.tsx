"use client";

import React from "react";
import { diaryImage, type StickerName } from "./DiaryArt";
import { cn } from "@/lib/utils";

export type IllustrationName =
  | "morning-ritual"
  | "evening-ritual"
  | "goals-journey"
  | "spiritual-lantern"
  | "finance-envelopes"
  | "wellness-water"
  | "achievement-jar"
  | "shopping-basket"
  | "prayer-mosque"
  | "adhkar-beads"
  | "journal-notebook"
  | "reading-books"
  | "focus-hourglass"
  | "calendar-desk"
  | "cute-bunny-planner"
  | "cute-cat-tasks"
  | "cute-heart-mood"
  | "cute-flower-habit"
  | "cute-skincare-care"
  | "cute-moon-sleep"
  | "cute-tea-journal"
  | "cute-sparkle-star"
  | "cute-gift-wrapped"
  | "cute-camera-memories"
  | "cute-piggy-pouch"
  | "cute-ribbon-calendar";

const art: Record<IllustrationName, StickerName | "beauty" | "wishes" | "dusk"> = {
  "morning-ritual": "tea", "evening-ritual": "moon", "goals-journey": "target",
  "spiritual-lantern": "lantern", "finance-envelopes": "letter", "wellness-water": "bottle",
  "achievement-jar": "wishes", "shopping-basket": "basket", "prayer-mosque": "dusk",
  "adhkar-beads": "beads", "journal-notebook": "planner", "reading-books": "books",
  "focus-hourglass": "hourglass", "calendar-desk": "calendar", "cute-bunny-planner": "tea",
  "cute-cat-tasks": "happy", "cute-heart-mood": "grateful", "cute-flower-habit": "tulips",
  "cute-skincare-care": "beauty", "cute-moon-sleep": "moon", "cute-tea-journal": "tea",
  "cute-sparkle-star": "letter", "cute-gift-wrapped": "trophy", "cute-camera-memories": "camera",
  "cute-piggy-pouch": "savings", "cute-ribbon-calendar": "calendar",
};

interface StoryIllustrationProps {
  name: IllustrationName;
  alt: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  priority?: boolean;
}

const SIZE_CLASSES = {
  sm: "h-16 w-16",
  md: "h-24 w-24",
  lg: "h-36 w-36",
};

export function StoryIllustration({
  name,
  alt,
  size = "md",
  className,
  priority = false,
}: StoryIllustrationProps) {
  const image = art[name];
  const scene = ["beauty", "wishes", "dusk"].includes(image);
  return (
    <div
      className={cn(
        "shrink-0 overflow-hidden rounded-2xl select-none pointer-events-none",
        SIZE_CLASSES[size],
        className,
        !scene && "diary-cutout"
      )}
    >
      <img
        src={diaryImage(image)}
        alt={alt}
        width={384}
        height={384}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={cn("h-full w-full", scene ? "object-cover" : "object-contain")}
      />
    </div>
  );
}
