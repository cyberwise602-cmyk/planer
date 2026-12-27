"use client";
import { useLabel } from "@/i18n/labels";

import { useState, useRef } from "react";
import Link from "next/link";
import { Check, GripVertical, Pencil, Plus } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, Field, Input, Select } from "@/components/ui/Primitives";
import { Sticker } from "@/components/ui/DiaryArt";
import { formatDateLocalized, getHijriDate, getWeekDates, getWeekStart, toISODate } from "@/lib/domain/dates";
import { occurrences, planningDate, taskFor } from "@/lib/domain/planner";
import type { Goal, Task } from "@/types/models";

export function Schedule({ date, week = false, goal }: { date: string; week?: boolean; goal?: Goal }) {
  const tr = useLabel();
  const { data, profile, upsertItem, notify } = useApp();
  const [draft, edit] = useState<Task | null>(null);
  const moved = useRef(false);
  const [hover, setHover] = useState("");
  const days = week ? getWeekDates(getWeekStart(date, profile.firstDayOfWeek)) : [date];
  const events = occurrences(data.calendarEvents, days[0], days.at(-1)!);
  const tasks = data.tasks.filter(
    (t) => !t.deletedAt && t.status !== "archived" && (!goal || goal.id === t.goalId),
  );
  const newTask = (d: string) => edit(taskFor(profile.id, "", d, goal?.id));

  function move(id: string, d: string) {
    setHover("");
    const t = tasks.find((t) => t.id === id);
    if (!t || t.dueDate === d) return;
    void upsertItem("tasks", { ...t, dueDate: d });
    notify("نُقلت المهمة إلى " + d, "info", () => void upsertItem("tasks", t));
  }
  const editor = (
    <BottomSheet
      open={!!draft}
      onClose={() => edit(null)}
      title={tasks.some((t) => t.id === draft?.id) ? "تعديل المهمة" : "مهمة جديدة"}
      sticker="planner"
    >
      {draft && (
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!draft.title.trim()) return;
            await upsertItem("tasks", { ...draft, title: draft.title.trim() });
            edit(null);
          }}
        >
          <Field label="العنوان">
            <Input required value={draft.title} onChange={(e) => edit({ ...draft, title: e.target.value })} />
          </Field>
          <Field label="التاريخ">
            <Input
              required
              type="date"
              value={draft.dueDate}
              onChange={(e) => edit({ ...draft, dueDate: e.target.value })}
            />
          </Field>
          <Field label="الوقت (اختياري)">
            <Input
              type="time"
              value={draft.dueTime ?? ""}
              onChange={(e) => edit({ ...draft, dueTime: e.target.value })}
            />
          </Field>
          <Field label="الهدف">
            <Select
              value={draft.goalId ?? ""}
              onChange={(e) => edit({ ...draft, goalId: e.target.value || undefined })}
            >
              <option value="">{tr("بدون هدف")}</option>
              {data.goals.map((g) => (
                <option value={g.id} key={g.id}>
                  {g.title}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit" className="w-full" disabled={!draft.title.trim()}>
            {tr("حفظ المهمة")}
          </Button>
        </form>
      )}
    </BottomSheet>
  );

  if (goal)
    return (
      <>
        {editor}
        <Button variant="secondary" onClick={() => newTask(date)}>
          <Plus size={16} />
          {tr("خطوة جديدة لهذا الهدف")}
        </Button>
      </>
    );
  return (
    <div className="space-y-3">
      {editor}
      {!week && (
        <div className="spread">
          <h2 className="font-bold">{tr("يومي بالساعة")}</h2>
          <Link className="index-link" href={"/calendar?date=" + date}>
            {tr("التقويم")}
          </Link>
        </div>
      )}
      {days.map((d) => {
        const items = [
          ...tasks
            .filter((t) => t.dueDate === d)
            .map((task) => ({
              task,
              id: task.id,
              time: task.dueTime || "24:00",
              title: task.title,
              kind: "task",
            })),
          ...events
            .filter((e) => e.startAt.startsWith(d))
            .map((e) => ({
              task: null,
              id: e.id,
              time: e.allDay ? "" : e.startAt.slice(11, 16),
              title: e.title,
              kind: "event",
            })),
          ...(data.periodPlans.find((p) => p.planType === "daily" && p.periodKey === d)?.timeBlocks ?? []).map(
            (b) => ({ task: null, id: b.id, time: b.start, title: b.title + " · " + b.end, kind: "block" }),
          ),
        ].sort((a, b) => a.time.localeCompare(b.time));
        return (
          <section
            key={d}
            data-drop={d}
            className="folio-card"
            data-over={hover === d}
            onDragOver={(e) => {
              e.preventDefault();
              setHover(d);
            }}
            onDrop={(e) => {
              e.preventDefault();
              move(e.dataTransfer.getData("text/plain"), d);
            }}
          >
            <div className="spread">
              {week ? (
                <Link href={"/planner/daily?date=" + d} className="font-bold text-primary">
                  {formatDateLocalized(d, profile.preferredLanguage, {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                  })}
                  {profile.showHijri && (
                    <small className="block text-muted">
                      {getHijriDate(d, profile.preferredLanguage, profile.hijriOffsetDays)}
                    </small>
                  )}
                </Link>
              ) : (
                <Sticker name="alarm" className="size-10" />
              )}
              <button className="index-link" onClick={() => newTask(d)} aria-label={tr("إضافة مهمة") + " " + d}>
                <Plus size={17} />
                {tr("مهمة")}
              </button>
            </div>
            {!items.length && <p className="text-xs text-muted">{tr("يوم هادئ")}</p>}
            {items.map(({ task, id, time, title, kind }) => (
              <div
                key={kind + id}
                className="time-row"
                data-kind={kind}
                draggable={!!task && week}
                onDragStart={(e) => e.dataTransfer.setData("text/plain", id)}
                onDragEnd={() => setHover("")}
              >
                <time>{time === "24:00" ? tr("مرن") : time || tr("طوال اليوم")}</time>
                {task ? (
                  <>
                    <button className="flex-1 text-start" onClick={() => edit(task)}>
                      <span className={task.status === "completed" ? "line-through" : ""}>{title}</span>{" "}
                      <Pencil className="inline text-muted" size={12} />
                    </button>
                    <button
                      type="button"
                      aria-label={tr("إنجاز المهمة") + " " + task.title}
                      aria-pressed={task.status === "completed"}
                      className="grid size-10 shrink-0 place-items-center"
                      onClick={() => {
                        const done = task.status === "completed";
                        void upsertItem("tasks", {
                          ...task,
                          status: done ? "todo" : "completed",
                          completedAt: done ? undefined : new Date().toISOString(),
                        });
                      }}
                    >
                      <span
                        className={
                          "grid size-6 place-items-center rounded-full border " +
                          (task.status === "completed" ? "bg-primary text-primary-text" : "border-line")
                        }
                      >
                        {task.status === "completed" && <Check size={15} />}
                      </span>
                    </button>
                    {week && (
                      <button
                        aria-label={tr("نقل المهمة")}
                        className="touch-none p-2"
                        onClick={(e) => {
                          if (!e.detail || !moved.current) edit(task);
                        }}
                        onPointerDown={(e) => {
                          moved.current = false;
                          if (e.pointerType !== "mouse") e.currentTarget.setPointerCapture(e.pointerId);
                        }}
                        onPointerMove={(e) => {
                          if (e.currentTarget.hasPointerCapture(e.pointerId))
                            setHover(
                              document
                                .elementFromPoint(e.clientX, e.clientY)
                                ?.closest<HTMLElement>("[data-drop]")?.dataset.drop || "",
                            );
                        }}
                        onPointerCancel={() => setHover("")}
                        onPointerUp={(e) => {
                          if (hover && hover !== d) {
                            moved.current = true;
                            move(id, hover);
                            e.preventDefault();
                          }
                          setHover("");
                        }}
                      >
                        <GripVertical size={18} />
                      </button>
                    )}
                  </>
                ) : (
                  <Link href={(kind === "event" ? "/calendar" : "/planner/daily") + "?date=" + d}>{title}</Link>
                )}
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

export function GoalSteps({ goal }: { goal: Goal }) {
  const tr = useLabel();
  const { profile, data, upsertItem } = useApp();
  const [date, set] = useState(() => planningDate(goal.year, toISODate(new Date(), profile.timezone)));
  const month = date.slice(0, 7);
  const week = getWeekStart(date, profile.firstDayOfWeek);
  const tasks = data.tasks.filter((t) => t.goalId === goal.id && !t.deletedAt && t.dueDate?.startsWith(month));
  const goals = goal.periodTargets ?? {};
  return (
    <section className="folio-card space-y-3">
      <h2>{tr("من الهدف إلى خطوة اليوم")}</h2>
      <Field label="يوم الخطوة">
        <Input
          type="date"
          value={date}
          onChange={(e) => {
            if (e.target.value) set(e.target.value);
          }}
        />
      </Field>
      <form
        key={month + week}
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          void upsertItem("goals", {
            ...goal,
            periodTargets: {
              ...goals,
              [month]: String(values.get("month")),
              [week]: String(values.get("week")),
            },
          });
        }}
      >
        <Field label={tr("هدف شهر") + " " + month}>
          <Input name="month" defaultValue={goals[month]} />
        </Field>
        <Field label={tr("هدف أسبوع") + " " + week}>
          <Input name="week" defaultValue={goals[week]} />
        </Field>
        <Button size="sm" type="submit">
          <Check size={15} />
          {tr("حفظ الخطة")}
        </Button>
      </form>
      <div className="text-sm">
        {tasks.filter((t) => t.status === "completed").length} / {tasks.length} {tr("خطوات الشهر")}
      </div>
      <Schedule date={date} goal={goal} />
    </section>
  );
}

export function PeriodTargets({ period }: { period: string }) {
  const { data } = useApp();
  return data.goals
    .filter((g) => g.periodTargets?.[period])
    .map((g) => (
      <Link className="folio-card block" key={g.id} href={"/goals/" + g.id}>
        <small className="text-primary">{g.title}</small>
        <p>{g.periodTargets![period]}</p>
      </Link>
    ));
}
