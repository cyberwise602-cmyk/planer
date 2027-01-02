"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarDays, CheckSquare, ChevronLeft } from "lucide-react";
import { addDays, parseISODate } from "@/lib/domain/dates";
import type { TimelineEntry } from "@/lib/domain/reminder-timeline";
import { ReminderIcon } from "./ReminderIcon";
import type { SmartReminder } from "@/types/models";

export function Agenda({ today, now, edit, timeline }: { today: string; now: Date; edit: (r: SmartReminder) => void; timeline: TimelineEntry[] }) {
  const [offset, setOffset] = useState(0);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const upcoming = timeline.filter(m => m.at > now.getTime());
  const items = upcoming.filter(m => m.date === days[offset]);
  const [expanded, setExpanded] = useState(false);
  const weekday = new Intl.DateTimeFormat("ar-DZ", { weekday: "short" });
  return (
    <section className="space-y-3" aria-label="أجندة التنبيهات">
      <div className="spread">
        <h2 className="font-editorial font-bold text-xl">تنبيهات الأسبوع</h2>
        <span className="text-xs text-muted">{items.length} تنبيه</span>
      </div>
      <div className="rounded-3xl border border-line bg-surface p-3">
        <div className="grid grid-cols-7 gap-1">
          {days.map((date, i) => {
            const day = parseISODate(date);
            const label = i === 0 ? "اليوم" : weekday.format(day);
            return (
              <button key={date} aria-pressed={offset === i} aria-label={label + " " + date} onClick={() => { setOffset(i); setExpanded(false); }}
                className="rounded-2xl flex flex-col items-center gap-1 py-2 text-muted aria-pressed:bg-primary aria-pressed:text-primary-text">
                <span className="text-[10px]">{label}</span>
                <b className="text-base tabular-nums">{day.getDate()}</b>
                <span className={`size-1 rounded-full bg-current ${upcoming.some(m => m.date === date) ? "" : "invisible"}`} />
              </button>
            );
          })}
        </div>
        {!items.length && <p className="py-5 text-center text-sm text-muted">{offset ? "لا تنبيهات في هذا اليوم." : "لا تنبيهات أخرى لهذا اليوم."}</p>}
        <div className="divide-y divide-line">
          {items.slice(0, expanded ? undefined : 4).map(m => {
            const content = <>
              <time dir="ltr" className="text-primary font-bold text-sm tabular-nums">{m.hhmm}</time>
              {m.source !== "tasks" && m.source !== "calendar" ? <ReminderIcon kind={m.reminder.kind} className="size-9 bg-surface-alt"/> :
                <span className="size-9 rounded-full bg-surface-alt grid place-items-center text-primary">{m.source === "tasks" ? <CheckSquare size={16}/> : <CalendarDays size={16}/>}</span>}
              <span className="flex-1 min-w-0 text-start">
                <b className="block text-sm truncate">{m.reminder.title}</b>
                <span className="block text-muted text-xs truncate mt-1">{m.source === "reminders" ? m.slotLabel || m.reminder.message : m.reminder.message}</span>
              </span>
              <ChevronLeft size={15} className="text-muted ltr:rotate-180"/>
            </>;
            const style = "flex items-center gap-3 py-3 w-full";
            return m.source === "reminders" ? <button key={m.id} className={style} onClick={() => edit(m.reminder)}>{content}</button> :
              <Link key={m.id} className={style} href={m.reminder.linkPath!}>{content}</Link>;
          })}
        </div>
        {items.length > 4 && <button className="min-h-11 w-full text-sm text-primary font-bold" onClick={() => setExpanded(!expanded)}>
          {expanded ? "عرض أقل" : `عرض الكل (${items.length})`}
        </button>}
      </div>
    </section>
  );
}
