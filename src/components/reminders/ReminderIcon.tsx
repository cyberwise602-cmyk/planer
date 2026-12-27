import { BellRing, Pill } from "lucide-react";
import { Sticker } from "@/components/ui/DiaryArt";
import type { ReminderKind } from "@/types/models";

export const reminderKinds = {
  water: { label: "الماء", href: "/health/water", sticker: "bottle" },
  prayer: { label: "الصلاة", href: "/spiritual/prayers", sticker: "mosque" },
  adhkar: { label: "الأذكار", href: "/spiritual", sticker: "beads" },
  medicine: { label: "الدواء", href: "/health", sticker: null },
  reading: { label: "القراءة", href: "/library", sticker: "books" },
  stretch: { label: "الحركة", href: "/health/exercise", sticker: "shoes" },
  sleep: { label: "النوم", href: "/health/sleep", sticker: "mask" },
  custom: { label: "مخصّص", href: "/reminders", sticker: null },
} as const;

export function ReminderIcon({ kind, className = "size-12 bg-surface-alt" }: { kind: ReminderKind; className?: string }) {
  const sticker = reminderKinds[kind]?.sticker;
  const Icon = kind === "medicine" ? Pill : BellRing;
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full text-primary ${className}`}>
      {sticker ? <Sticker name={sticker} className="size-[72%]" /> : <Icon className="size-1/2" strokeWidth={1.65} />}
    </span>
  );
}
