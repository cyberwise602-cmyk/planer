"use client";

import React, { useEffect, useState } from "react";

interface Particle {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  size: number;
  color: string;
  shape: "dot" | "petal" | "star";
}

const DEFAULT_COLORS = ["var(--primary)", "var(--secondary)", "var(--accent)", "var(--surface-alt)"];

/**
 * Trigger a lightweight, joyous petal/sparkle burst anywhere in the app
 * without causing React Context re-renders. Respects prefers-reduced-motion.
 */
export function triggerCelebration(accentColor?: string) {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  window.dispatchEvent(new CustomEvent("my2027:celebrate", { detail: { color: accentColor } }));
}

export function CelebrationHost() {
  const [bursts, setBursts] = useState<{ id: number; particles: Particle[] }[]>([]);

  useEffect(() => {
    let seq = 0;
    const onCelebrate = (e: Event) => {
      const custom = e as CustomEvent<{ color?: string }>;
      const palette = custom.detail?.color
        ? [custom.detail.color, ...DEFAULT_COLORS.slice(0, 4)]
        : DEFAULT_COLORS;
      const burstId = ++seq;
      const particles: Particle[] = Array.from({ length: 16 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.35;
        const dist = 46 + Math.random() * 68;
        return {
          id: i,
          dx: Math.round(Math.cos(angle) * dist),
          dy: Math.round(Math.sin(angle) * dist - 28),
          rot: Math.round((Math.random() - 0.5) * 320),
          size: 6 + Math.round(Math.random() * 5),
          color: palette[i % palette.length],
          shape: i % 3 === 0 ? "star" : i % 2 === 0 ? "petal" : "dot",
        };
      });

      setBursts((prev) => [...prev.slice(-2), { id: burstId, particles }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== burstId));
      }, 820);
    };

    window.addEventListener("my2027:celebrate", onCelebrate);
    return () => window.removeEventListener("my2027:celebrate", onCelebrate);
  }, []);

  if (bursts.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      {bursts.map((burst) => (
        <div key={burst.id} className="relative">
          {burst.particles.map((p) => (
            <span
              key={p.id}
              className="celebrate-particle absolute left-0 top-0"
              style={
                {
                  width: `${p.size}px`,
                  height: p.shape === "petal" ? `${p.size * 1.45}px` : `${p.size}px`,
                  backgroundColor: p.color,
                  borderRadius: p.shape === "petal" ? "60% 40% 60% 40%" : p.shape === "star" ? "2px" : "999px",
                  "--dx": `${p.dx}px`,
                  "--dy": `${p.dy}px`,
                  "--rot": `${p.rot}deg`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      ))}
    </div>
  );
}
