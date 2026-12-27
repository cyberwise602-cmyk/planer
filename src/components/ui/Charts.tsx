"use client";

import React from "react";

/**
 * Lightweight, zero-dependency, accessible SVG Radar Chart for Wheel of Life.
 * Scales crisply on 320px smartphones without layout overflow.
 */
export function WheelOfLifeRadar({
  items,
  size = 280,
}: {
  items: { label: string; value: number; color?: string }[];
  size?: number;
}) {
  if (items.length < 3) {
    return (
      <div className="flex h-48 items-center justify-center rounded-2xl bg-surface-alt text-xs text-muted">
        اختر 3 مجالات على الأقل لعرض عجلة الحياة.
      </div>
    );
  }

  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.34;
  const n = items.length;

  const point = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / n - Math.PI / 2;
    const r = (Math.max(0, Math.min(10, value)) / 10) * maxR;
    return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  };

  const rings = [2, 4, 6, 8, 10];
  const polygonPoints = items.map((it, i) => {
    const p = point(i, it.value);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(" ");

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="mx-auto w-full max-w-[320px] h-auto"
      role="img"
      aria-label="مخطط عجلة الحياة"
    >
      {rings.map((level) => {
        const pts = items
          .map((_, i) => {
            const p = point(i, level);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(" ");
        return (
          <polygon
            key={level}
            points={pts}
            fill="none"
            stroke="var(--border)"
            strokeWidth={level === 10 ? 1.4 : 0.9}
          />
        );
      })}
      {items.map((it, i) => {
        const end = point(i, 10);
        const labelPos = point(i, 12.1);
        return (
          <g key={it.label}>
            <line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="var(--border)" strokeWidth={0.9} />
            <text
              x={labelPos.x}
              y={labelPos.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="9.5"
              fill="var(--text)"
              fontWeight="500"
            >
              {it.label.length > 10 ? `${it.label.slice(0, 9)}…` : it.label}
            </text>
          </g>
        );
      })}
      <polygon
        points={polygonPoints}
        fill="var(--primary)"
        fillOpacity={0.22}
        stroke="var(--primary)"
        strokeWidth={2}
      />
      {items.map((it, i) => {
        const p = point(i, it.value);
        return (
          <circle
            key={`dot-${it.label}`}
            cx={p.x}
            cy={p.y}
            r={3.8}
            fill={it.color || "var(--primary)"}
            stroke="var(--surface)"
            strokeWidth={1.5}
          >
            <title>{`${it.label}: ${it.value}/10`}</title>
          </circle>
        );
      })}
    </svg>
  );
}
