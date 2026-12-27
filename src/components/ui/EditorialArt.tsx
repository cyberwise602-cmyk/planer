"use client";

import React from "react";

/**
 * Handcrafted editorial botanical morning composition for the Home Hero.
 * Original lightweight line & wash SVG — zero stock art.
 */
export function MorningBotanicalHeader({
  accent = "var(--primary)",
  gold = "var(--accent)",
}: {
  accent?: string;
  gold?: string;
}) {
  return (
    <svg
      viewBox="0 0 140 110"
      fill="none"
      className="h-24 w-28 shrink-0 select-none"
      aria-hidden="true"
    >
      {/* Warm sun disc */}
      <circle cx="96" cy="34" r="22" fill={gold} fillOpacity="0.18" />
      <circle cx="96" cy="34" r="12" fill={gold} fillOpacity="0.32" />
      {/* Graceful arched stem */}
      <path
        d="M28 104C42 74 58 46 86 24"
        stroke={accent}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Olive / eucalyptus leaves */}
      <path
        d="M52 72C36 69 29 58 29 48C41 49 52 57 52 72Z"
        fill={accent}
        fillOpacity="0.18"
        stroke={accent}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M58 64C72 68 83 61 89 51C76 47 64 52 58 64Z"
        fill={accent}
        fillOpacity="0.26"
        stroke={accent}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M66 49C53 42 50 30 52 21C62 25 69 35 66 49Z"
        fill={accent}
        fillOpacity="0.14"
        stroke={accent}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M78 36C91 40 101 34 108 26C95 21 84 25 78 36Z"
        fill={gold}
        fillOpacity="0.28"
        stroke={accent}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Small delicate berry buds */}
      <circle cx="48" cy="84" r="2.6" fill={gold} fillOpacity="0.7" />
      <circle cx="100" cy="64" r="2" fill={accent} fillOpacity="0.55" />
      <path d="M16 104H126" stroke={accent} strokeOpacity="0.18" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Distinct botanical flower SPECIES for every mood in Mood Garden.
 * Each mood has its own silhouette — NOT identical circle ellipses.
 */
export function BotanicalMoodFlower({
  moodKey,
  color,
  filled = false,
  size = 36,
  title,
}: {
  moodKey?: string;
  color?: string;
  filled?: boolean;
  size?: number;
  title?: string;
}) {
  const stroke = filled ? "#1F2421" : "#B8B0A0";
  const c = filled ? color || "#3E6250" : "transparent";

  if (!filled) {
    // Delicate unbloomed seed bud on open canvas
    return (
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none" role={title ? "img" : undefined}>
        {title ? <title>{title}</title> : null}
        <circle cx="20" cy="20" r="3" fill="#CFC8B8" fillOpacity="0.7" />
        <circle cx="20" cy="20" r="7.5" stroke="#CFC8B8" strokeWidth="0.9" strokeDasharray="2 3" />
      </svg>
    );
  }

  switch (moodKey) {
    case "happy": // Radiant chamomile / sunflower
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" role={title ? "img" : undefined}>
          {title ? <title>{title}</title> : null}
          <path d="M20 26V36" stroke="#4D6E54" strokeWidth="1.4" strokeLinecap="round" />
          <g transform="translate(20,17)">
            {Array.from({ length: 10 }, (_, i) => (
              <ellipse
                key={i}
                cx="0"
                cy="-9"
                rx="2.6"
                ry="5.8"
                fill={c}
                fillOpacity="0.9"
                transform={`rotate(${i * 36})`}
              />
            ))}
            <circle r="4.6" fill="#7D5A2B" />
            <circle cx="-1.3" cy="-1.3" r="1.2" fill="#E8C988" />
          </g>
        </svg>
      );
    case "calm": // Serene lotus blossom
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" role={title ? "img" : undefined}>
          {title ? <title>{title}</title> : null}
          <path d="M12 31C16 33 24 33 28 31" stroke="#3E6250" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M20 9C24 14 25 21 20 28C15 21 16 14 20 9Z" fill={c} fillOpacity="0.92" />
          <path d="M20 28C13 26 9 20 9 13C15 15 19 20 20 28Z" fill={c} fillOpacity="0.62" />
          <path d="M20 28C27 26 31 20 31 13C25 15 21 20 20 28Z" fill={c} fillOpacity="0.62" />
          <circle cx="20" cy="22" r="2.2" fill="#F7E6BC" />
        </svg>
      );
    case "excited": // Wild red-terracotta poppy
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" role={title ? "img" : undefined}>
          {title ? <title>{title}</title> : null}
          <path d="M20 22C20 28 19 32 18 36" stroke="#4D6E54" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="15" cy="14" r="7.5" fill={c} fillOpacity="0.88" />
          <circle cx="25" cy="14" r="7.5" fill={c} fillOpacity="0.78" />
          <circle cx="16" cy="21" r="6.5" fill={c} fillOpacity="0.72" />
          <circle cx="24" cy="21" r="6.5" fill={c} fillOpacity="0.92" />
          <circle cx="20" cy="17.5" r="3.4" fill="#2A1F1D" />
          <circle cx="20" cy="17.5" r="1.2" fill="#E8C988" />
        </svg>
      );
    case "grateful": // Golden tulip
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" role={title ? "img" : undefined}>
          {title ? <title>{title}</title> : null}
          <path d="M20 25V36" stroke="#4D6E54" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M20 34C15 33 13 29 12 26C16 27 19 30 20 34Z" fill="#6F8B74" fillOpacity="0.75" />
          <path d="M12 14C12 22 15 26 20 26C25 26 28 22 28 14L24 17L20 9L16 17L12 14Z" fill={c} fillOpacity="0.9" />
          <path d="M20 9L20 26" stroke="#FFFDF9" strokeOpacity="0.4" strokeWidth="1" />
        </svg>
      );
    case "anxious": // Tall lavender sprig
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" role={title ? "img" : undefined}>
          {title ? <title>{title}</title> : null}
          <path d="M20 36C20 26 20 18 20 8" stroke="#53685A" strokeWidth="1.4" strokeLinecap="round" />
          {[11, 16, 21, 26].map((y, idx) => (
            <React.Fragment key={y}>
              <ellipse cx={16.5} cy={y} rx="3.2" ry="2.2" fill={c} fillOpacity={0.92 - idx * 0.08} transform={`rotate(-24 16.5 ${y})`} />
              <ellipse cx={23.5} cy={y + 1.5} rx="3.2" ry="2.2" fill={c} fillOpacity={0.82 - idx * 0.08} transform={`rotate(24 23.5 ${y + 1.5})`} />
            </React.Fragment>
          ))}
          <ellipse cx="20" cy="7.5" rx="2.3" ry="3.2" fill={c} />
        </svg>
      );
    case "sad": // Drooping bluebell
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" role={title ? "img" : undefined}>
          {title ? <title>{title}</title> : null}
          <path d="M13 36C13 24 16 11 26 11" stroke="#4F6B60" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M26 11C21 12 19 19 20 24C23 23 26 24 28 26C30 23 32 22 33 22C32 16 29 11 26 11Z" fill={c} fillOpacity="0.88" />
          <circle cx="24" cy="24" r="1.4" fill="#E8D8A6" />
        </svg>
      );
    case "overwhelmed": // Layered dusty rose
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" role={title ? "img" : undefined}>
          {title ? <title>{title}</title> : null}
          <path d="M20 27V36" stroke="#4D6E54" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="20" cy="18" r="10.5" fill={c} fillOpacity="0.38" />
          <path d="M20 10C25 10 27 14 27 18C27 22 23 26 19 25C15 24 13 21 13 17C13 13 16 10 20 10Z" fill={c} fillOpacity="0.72" />
          <path d="M20 13C22.8 13 24 15.2 24 17.5C24 20 22 21.6 19.5 21.5C17 21.4 16 19.5 16 17.5C16 15.5 17.5 14 19.5 14" stroke="#FFFDF9" strokeOpacity="0.8" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "tired": // Soft eucalyptus olive leaf sprig
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" role={title ? "img" : undefined}>
          {title ? <title>{title}</title> : null}
          <path d="M12 34C18 26 24 18 28 8" stroke={stroke} strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="15" cy="24" r="4.8" fill={c} fillOpacity="0.65" />
          <circle cx="24" cy="23" r="4.5" fill={c} fillOpacity="0.75" />
          <circle cx="19" cy="15" r="4.5" fill={c} fillOpacity="0.82" />
          <circle cx="27" cy="13" r="4" fill={c} fillOpacity="0.68" />
        </svg>
      );
    default: // Calm minimal daisy / neutral
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" role={title ? "img" : undefined}>
          {title ? <title>{title}</title> : null}
          <path d="M20 24V36" stroke="#5E7364" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="20" cy="12" r="4.5" fill={c} fillOpacity="0.75" />
          <circle cx="26.5" cy="17" r="4.5" fill={c} fillOpacity="0.65" />
          <circle cx="24" cy="24" r="4.5" fill={c} fillOpacity="0.78" />
          <circle cx="16" cy="24" r="4.5" fill={c} fillOpacity="0.68" />
          <circle cx="13.5" cy="17" r="4.5" fill={c} fillOpacity="0.72" />
          <circle cx="20" cy="18" r="3.4" fill="var(--secondary)" />
        </svg>
      );
  }
}

/**
 * Hand-illustrated apothecary Achievement Jar with cork stopper, twine tie,
 * subtle glass curvature highlights, and organically folded origami notes.
 */
export function IllustratedAchievementJar({
  colors,
  animateLatest = false,
}: {
  colors: string[];
  animateLatest?: boolean;
}) {
  const notes = colors.slice(-16);
  const positions = [
    { x: 64, y: 218, r: -14 },
    { x: 108, y: 222, r: 9 },
    { x: 146, y: 214, r: -6 },
    { x: 84, y: 202, r: 16 },
    { x: 128, y: 198, r: -12 },
    { x: 58, y: 194, r: 7 },
    { x: 152, y: 190, r: 14 },
    { x: 96, y: 182, r: -8 },
    { x: 132, y: 176, r: 18 },
    { x: 70, y: 172, r: -11 },
    { x: 112, y: 164, r: 5 },
    { x: 146, y: 158, r: -15 },
    { x: 84, y: 150, r: 12 },
    { x: 124, y: 142, r: -9 },
    { x: 98, y: 128, r: 6 },
    { x: 114, y: 114, r: -10 },
  ];

  return (
    <svg
      viewBox="0 0 240 280"
      className="mx-auto w-full max-w-[235px] select-none"
      fill="none"
      role="img"
      aria-label="جرة الإنجازات"
    >
      {/* Ground shadow */}
      <ellipse cx="120" cy="260" rx="76" ry="8" fill="#1F2421" fillOpacity="0.07" />
      {/* Cork stopper */}
      <path d="M88 18H152L147 44H93L88 18Z" fill="#C9A87C" stroke="#8C6D46" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M96 24H144M98 31H136" stroke="#8C6D46" strokeOpacity="0.3" strokeWidth="1" strokeLinecap="round" />
      {/* Glass rim & neck */}
      <rect x="78" y="42" width="84" height="12" rx="6" fill="var(--surface)" fillOpacity="0.82" stroke="#3E6250" strokeOpacity="0.35" strokeWidth="1.5" />
      {/* Jar body */}
      <path
        d="M84 54H156C182 68 194 90 194 120V220C194 244 176 256 150 256H90C64 256 46 244 46 220V120C46 90 58 68 84 54Z"
        fill="var(--surface)"
        fillOpacity="0.58"
        stroke="#3E6250"
        strokeOpacity="0.32"
        strokeWidth="1.8"
      />
      {/* Twine ribbon around neck */}
      <path d="M77 62C102 68 138 68 163 62" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M79 66C104 71 136 71 161 66" stroke="#9A7836" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M120 67L112 80M120 67L129 79" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" />
      {/* Small botanical charm tag */}
      <g transform="translate(132,74) rotate(8)">
        <rect width="34" height="20" rx="3" fill="#F7F3EC" stroke="var(--accent)" strokeWidth="1" />
        <text x="17" y="13" textAnchor="middle" fontSize="8" fill="#66625A" fontFamily="serif">2027</text>
      </g>
      {/* Folded paper notes inside */}
      {notes.map((c, idx) => {
        const pos = positions[idx % positions.length];
        const isLast = animateLatest && idx === notes.length - 1;
        return (
          <g
            key={`${idx}-${c}`}
            className={isLast ? "animate-note-drop" : undefined}
            transform={`translate(${pos.x},${pos.y}) rotate(${pos.r})`}
          >
            <rect x="-18" y="-11" width="36" height="22" rx="3.5" fill={c} stroke="#1F2421" strokeOpacity="0.16" strokeWidth="0.9" />
            <path d="M-18 -11L0 1L18 -11" stroke="#1F2421" strokeOpacity="0.16" strokeWidth="0.9" />
            <line x1="-10" y1="6" x2="10" y2="6" stroke="#1F2421" strokeOpacity="0.14" strokeWidth="1" strokeLinecap="round" />
          </g>
        );
      })}
      {/* Glass reflections */}
      <path d="M62 112C59 144 59 180 62 214" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M178 122C180 144 180 176 178 198" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="64" cy="96" r="3.2" fill="#FFFFFF" fillOpacity="0.75" />
    </svg>
  );
}

/**
 * Editorial Empty State line-art illustrations — calm, organic, no dashed boxes.
 */
export function EditorialEmptyIllustration({
  variant = "leaf",
  accent = "var(--primary)",
}: {
  variant?: "leaf" | "notebook" | "compass" | "crescent" | "jar";
  accent?: string;
}) {
  if (variant === "notebook") {
    return (
      <svg viewBox="0 0 110 84" className="mx-auto h-20 w-24" fill="none" aria-hidden="true">
        <ellipse cx="55" cy="76" rx="34" ry="5" fill={accent} fillOpacity="0.09" />
        <rect x="26" y="14" width="58" height="58" rx="6" fill="var(--surface)" stroke={accent} strokeWidth="1.4" />
        <line x1="36" y1="14" x2="36" y2="72" stroke={accent} strokeOpacity="0.35" strokeWidth="1.1" />
        <line x1="44" y1="28" x2="72" y2="28" stroke={accent} strokeOpacity="0.28" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="44" y1="38" x2="68" y2="38" stroke={accent} strokeOpacity="0.28" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="44" y1="48" x2="60" y2="48" stroke="var(--accent)" strokeOpacity="0.6" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M74 62L92 22L97 24L79 64L72 68L74 62Z" fill="var(--secondary)" stroke={accent} strokeWidth="1.1" strokeLinejoin="round" />
      </svg>
    );
  }
  if (variant === "crescent") {
    return (
      <svg viewBox="0 0 110 84" className="mx-auto h-20 w-24" fill="none" aria-hidden="true">
        <circle cx="55" cy="40" r="28" fill="var(--accent)" fillOpacity="0.09" />
        <path d="M62 16A22 22 0 1 0 74 54A17 17 0 1 1 62 16Z" fill="var(--primary)" fillOpacity="0.16" stroke="var(--primary)" strokeWidth="1.4" />
        <path d="M74 20L76 26L82 28L76 30L74 36L72 30L66 28L72 26L74 20Z" fill="var(--accent)" />
      </svg>
    );
  }
  if (variant === "compass") {
    return (
      <svg viewBox="0 0 110 84" className="mx-auto h-20 w-24" fill="none" aria-hidden="true">
        <circle cx="55" cy="42" r="26" fill="var(--surface)" stroke={accent} strokeWidth="1.3" />
        <circle cx="55" cy="42" r="20" stroke={accent} strokeOpacity="0.22" strokeDasharray="3 3" strokeWidth="1" />
        <path d="M65 29L59 46L45 55L51 38L65 29Z" fill={accent} fillOpacity="0.2" stroke={accent} strokeWidth="1.2" strokeLinejoin="round" />
        <circle cx="55" cy="42" r="2.5" fill="var(--accent)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 110 84" className="mx-auto h-20 w-24" fill="none" aria-hidden="true">
      <ellipse cx="55" cy="74" rx="28" ry="5" fill={accent} fillOpacity="0.09" />
      <path d="M55 70C55 50 56 32 62 16" stroke={accent} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M55 52C38 50 30 39 30 28C43 29 53 39 55 52Z" fill={accent} fillOpacity="0.16" stroke={accent} strokeWidth="1.2" />
      <path d="M58 40C72 41 81 32 85 22C72 20 62 28 58 40Z" fill="var(--accent)" fillOpacity="0.22" stroke={accent} strokeWidth="1.1" />
    </svg>
  );
}

/**
 * Subtle geometric Islamic rosette accent (understated, respectful).
 */
export function GeometricRosette({ className = "h-16 w-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} fill="none" aria-hidden="true">
      <g transform="translate(40,40)" stroke="var(--accent)" strokeOpacity="0.45" strokeWidth="1">
        <rect x="-20" y="-20" width="40" height="40" />
        <rect x="-20" y="-20" width="40" height="40" transform="rotate(45)" />
        <circle r="10" stroke="var(--primary)" strokeOpacity="0.35" />
        <circle r="3" fill="var(--accent)" fillOpacity="0.55" />
      </g>
    </svg>
  );
}
