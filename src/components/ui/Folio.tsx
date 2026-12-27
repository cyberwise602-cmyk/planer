import React from "react";

export function Rosette({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" aria-hidden="true" className={className}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse
          key={a}
          cx="22"
          cy="11"
          rx="7.5"
          ry="10"
          transform={`rotate(${a} 22 22)`}
          fill="var(--primary)"
        />
      ))}
      {[36, 108, 180, 252, 324].map((a) => (
        <ellipse
          key={a}
          cx="22"
          cy="13"
          rx="5.2"
          ry="7.5"
          transform={`rotate(${a} 22 22)`}
          fill="var(--secondary)"
        />
      ))}
      <circle cx="22" cy="22" r="6" fill="var(--accent)" />
      <circle cx="20" cy="21" r="1.1" fill="#6E3A49" />
      <circle cx="24" cy="21" r="1.1" fill="#6E3A49" />
      <path d="M20.5 23.5q1.5 1.4 3 0" stroke="#6E3A49" strokeWidth="1.1" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Summit({ tone }: { tone: string }) {
  return (
    <svg aria-hidden="true" className="summit" viewBox="0 0 180 144" fill="none">
      <circle cx="81" cy="69" r="46" fill="var(--accent)" />
      <path d="M2 66L42 57L116 61L36 65M63 41L126 35L169 39" fill="var(--surface)" />
      <path fill="var(--secondary)" d="M16 119L95 50L157 120" />
      <path fill={tone} d="M0 119L45 81L52 84L95 49L83 76L81 70L61 92L72 91L49 125L0 136" />
      <path fill="var(--muted)" opacity=".55" d="M0 130L58 96L67 99L94 72L100 86L114 77L162 120L135 143H0" />
      <path fill="var(--primary)" opacity=".7" d="M0 109L36 95L63 108L93 100L156 144H0" />
      <path stroke="var(--surface-alt)" strokeWidth="3" d="M112 144C13 109 128 111 80 103C59 100 86 95 89 94" />
      <path stroke="#6E3A49" strokeWidth="2" d="M95 49V24" />
      <path fill="var(--primary)" d="M96 24L119 31L96 38" />
    </svg>
  );
}
