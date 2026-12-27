"use client";
import {useLabel} from "@/i18n/labels";
import Link from "next/link";
import { occurrences, overlapping, planningDate } from "@/lib/domain/planner";

import React, { useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Download, Plus, Star, Trash2, Upload } from "lucide-react";
import { diaryImage, Sticker, type StickerName } from "@/components/ui/DiaryArt";
import { useApp } from "@/context/AppContext";
import {
  BottomSheet,
  Button,
  EmptyState,
  Field,
  Input,
  Select,
  Tabs,
  Textarea,
} from "@/components/ui/Primitives";
import {
  addDays,
  formatDateLocalized,
  formatMonthName,
  getHijriDate,
  getMonthDays,
  getWeekdayLabels,
  getWeekDates,
  getWeekStart,
  toISODate,
} from "@/lib/domain/dates";
import { exportEventsToICS, parseICS } from "@/lib/domain/ics";
import { calculatePrayerTimes } from "@/lib/domain/prayer";
import { getHolidaysForDate, getHolidaysForMonth } from "@/lib/domain/holidays2027";
import { downloadBlob, uid } from "@/lib/utils";
import type { CalendarEvent } from "@/types/models";
import styles from "./calendar.module.css";

const MONTH_SCENES = [
  "morning", "evening", "dusk", "garden", "market", "terrace",
  "summit", "snapshots", "desk", "shelf", "bedroom", "wishes",
];

const VIEWS = [
  { key: "month", label: "شهر" },
  { key: "week", label: "أسبوع" },
  { key: "day", label: "يوم" },
  { key: "agenda", label: "أجندة" },
  { key: "year", label: "سنة" },
];

const EVENT_TYPES: { key: string; label: string; art: StickerName; color: string }[] = [
  { key: "personal", label: "شخصي", art: "letter", color: "#3E6250" },
  { key: "work", label: "عمل", art: "planner", color: "#2C4E68" },
  { key: "health", label: "صحّة", art: "shoes", color: "#A65C43" },
  { key: "birthday", label: "عيد ميلاد", art: "bow", color: "#9F5E6B" },
];

const PRAYERS = { fajr: "الفجر", dhuhr: "الظهر", asr: "العصر", maghrib: "المغرب", isha: "العشاء" };

function DateFlower() {
  return (
    <svg viewBox="0 0 40 40" className={styles.flower} aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <circle key={i} cx="20" cy="9" r="8.6" transform={`rotate(${45 * i} 20 20)`} />
      ))}
      <circle cx="20" cy="20" r="10" />
    </svg>
  );
}

export default function CalendarPage() {
  const tr=useLabel();
  const { profile, preferences, data, upsertItem, removeItem, notify } = useApp();
  const todayIso = toISODate(new Date(), profile.timezone);
  const [view, setView] = useState<"month" | "agenda" | "week" | "day" | "year">("month");
  const [selectedDate, setSelectedDate] = useState(()=>planningDate(profile.activeYear,todayIso));
  const month = Number(selectedDate.slice(5, 7));
  const year = Number(selectedDate.slice(0, 4));
  const locale = profile.preferredLanguage;
  const [showPrayers, setShowPrayers] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const touch = useRef<[number, number] | null>(null);
  React.useEffect(() => {
    const date = new URLSearchParams(window.location.search).get("date");
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && addDays(date, 0) === date) setSelectedDate(date);
  }, []);

  const [editing,setEditing]=useState<CalendarEvent>();
  const [warning,setWarning]=useState("");
  const defaults = {
    title: "",
    description: "",
    date: todayIso,
    startTime: "10:00",
    endTime: "11:00",
    allDay: false,
    category: "personal",
    color: "#3E6250",
    isBirthday: false,
    prayerAnchor: "" as "" | "fajr" | "dhuhr" | "asr" | "maghrib" | "isha",
    rrule: "",
  };
  const [form,setForm]=useState(defaults);

  const sortedEvents = useMemo(
    () => occurrences(data.calendarEvents,addDays(year+"-01-01",-7),addDays(year+"-12-31",7)),
    [data.calendarEvents,year]
  );

  const monthDays = getMonthDays(year, month, profile.firstDayOfWeek);
  const weekdays = getWeekdayLabels(profile.firstDayOfWeek, profile.preferredLanguage, true);
  const weekDates = getWeekDates(getWeekStart(selectedDate, profile.firstDayOfWeek));

  const eventsByDate = useMemo(() => {
    const byDate = new Map<string, CalendarEvent[]>();
    for (const event of sortedEvents) {
      const date = event.startAt.slice(0, 10);
      if (!byDate.has(date)) byDate.set(date, []);
      byDate.get(date)!.push(event);
    }
    return byDate;
  }, [sortedEvents]);
  const taskDates = useMemo(() => new Set(
    data.tasks.filter(t => !t.deletedAt && t.dueDate).map(t => t.dueDate)
  ), [data.tasks]);

  const dayEvents = eventsByDate.get(selectedDate) ?? [];
  const dayTasks = data.tasks.filter((t) => !t.deletedAt && t.dueDate === selectedDate);
  const dayHolidays = getHolidaysForDate(selectedDate);
  const otherHolidays = getHolidaysForMonth(year, month).filter(h => h.date !== selectedDate);

  const prayerTimes = useMemo(() => {
    try {
      return calculatePrayerTimes(selectedDate, profile.latitude, profile.longitude, profile.timezone, preferences.prayerSettings);
    } catch {
      return null;
    }
  }, [selectedDate, profile.latitude, profile.longitude, profile.timezone, preferences.prayerSettings]);

  function changeMonth(delta: number) {
    const lastDay = new Date(year, month + delta, 0).getDate();
    const day = Math.min(Number(selectedDate.slice(-2)), lastDay);
    setSelectedDate(toISODate(new Date(year, month - 1 + delta, day, 12)));
  }

  const period = { month: "الشهر", week: "الأسبوع", day: "اليوم", year: "العام", agenda: "" }[view];

  function movePeriod(step: number) {
    if (view === "week" || view === "day") {
      setSelectedDate(addDays(selectedDate, step * (view === "week" ? 7 : 1)));
    } else {
      changeMonth(view === "year" ? step * 12 : step);
    }
  }

  function openDay(date: string) {
    setSelectedDate(date);
    setView("day");
  }

  function openEvent() {
    setEditing(undefined); setWarning("");
    setForm({ ...defaults, date: selectedDate });
    setSheetOpen(true);
  }

  async function saveEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    const now = new Date().toISOString();
    if (!form.allDay && (!form.startTime || !form.endTime || form.endTime<=form.startTime)) return notify("وقت النهاية يجب أن يكون بعد البداية.","warning");
    const ev: CalendarEvent = {
      ...editing,
      id: editing?.id??uid(),
      userId: profile.id,
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.isBirthday ? "birthday" : form.category,
      color: form.color,
      startAt: form.allDay ? `${form.date}T00:00:00` : `${form.date}T${form.startTime}:00`,
      endAt: form.allDay ? `${form.date}T23:59:59` : `${form.date}T${form.endTime}:00`,
      allDay: form.allDay,
      timezone: profile.timezone,
      rrule: form.rrule || (form.isBirthday ? "FREQ=YEARLY" : undefined),
      prayerAnchor: form.prayerAnchor || undefined,
      isBirthday: form.isBirthday,
      notes: editing?.notes??"",
      createdAt: editing?.createdAt??now,
      updatedAt: now,
    };
    const conflict=overlapping(data.calendarEvents,ev);
    if(conflict&&!warning){setWarning(conflict.title+" · "+conflict.startAt.slice(0,10));return}
    await upsertItem("calendarEvents", ev);
    setSelectedDate(form.date);
    setSheetOpen(false);
    setForm({ ...form, title: "", description: "" });
    notify(editing?"حُفظ التعديل.":"أُضيف الموعد إلى التقويم.");
  }

  async function handleImportICS(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const parsed = parseICS(await file.text());
    const now = new Date().toISOString();
    for (const item of parsed) {
      await upsertItem("calendarEvents", { ...item, id: uid(), userId: profile.id, createdAt: now, updatedAt: now });
    }
    notify(`تم استيراد ${parsed.length} موعدًا.`);
    e.target.value = "";
  }

  const agenda = [
    ...dayTasks.map(task => ({ time: task.dueTime || "24:00", task, event: null })),
    ...dayEvents.map(event => ({ time: event.allDay ? "" : event.startAt.slice(11, 16), event, task: null })),
  ].sort((a, b) => a.time.localeCompare(b.time));

  function editEvent(event: CalendarEvent) {
    const source=data.calendarEvents.find(e=>e.id===event.id)!;
    setEditing(source);setWarning("");
    setForm({...source, date:source.startAt.slice(0,10),startTime:source.startAt.slice(11,16),endTime:source.endAt.slice(11,16),rrule:source.rrule||"",prayerAnchor:source.prayerAnchor||""});
    setSheetOpen(true);
  }
  function deleteEventButton(event: CalendarEvent) {
    return (
      <button className="touch-target grid shrink-0 place-items-center text-muted hover:text-danger"
        type="button" aria-label={`حذف الموعد «${event.title}»`} onClick={() => removeItem("calendarEvents", event.id, true)}>
        <Trash2 size={16} />{event.rrule&&<small>السلسلة</small>}
      </button>
    );
  }

  return (
    <div className={styles.calendar}>
      <header className={styles.cover}>
        <img key={month} className="turn" src={diaryImage(MONTH_SCENES[month - 1])} alt="" draggable={false} />
        <div className={styles.rings} aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => <i key={i} />)}
        </div>
        <div className={styles.caption}>
          <h1 aria-live="polite">
            {view === "agenda" ? "أجندتي · "+year : view === "year" ? year : (
              <>{formatMonthName(month, locale)} <span>{year}</span></>
            )}
          </h1>
          <div className={styles.arrows}>
            {period && <button type="button" aria-label={`${period} السابق`} onClick={() => movePeriod(-1)}>
              <ChevronRight size={19} className="ltr:rotate-180" />
            </button>}
            <button type="button" onClick={() => view === "agenda" ? openDay(todayIso) : setSelectedDate(todayIso)}>{tr("اليوم")}</button>
            {period && <button type="button" aria-label={`${period} التالي`} onClick={() => movePeriod(1)}>
              <ChevronLeft size={19} className="ltr:rotate-180" />
            </button>}
          </div>
        </div>
      </header>

      <div className={styles.toolbar}>
        <Tabs items={VIEWS} active={view} onChange={key => setView(key as typeof view)} />
        <Button size="icon" aria-label="إضافة موعد" onClick={openEvent}><Plus size={21} /></Button>
      </div>

      {view === "month" && (
        <section aria-label="تقويم الشهر">
          <div className={styles.weekdays}>
            {weekdays.map(day => <span key={day}>{day}</span>)}
          </div>
          <div key={year + "-" + month} className={`turn ${styles.days}`}
            onTouchStart={e => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
            onTouchCancel={() => { touch.current = null; }}
            onTouchEnd={e => {
              if (!touch.current) return;
              const dx = e.changedTouches[0].clientX - touch.current[0];
              const dy = e.changedTouches[0].clientY - touch.current[1];
              if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.6)) changeMonth(Math.sign(dx) * (document.documentElement.dir === "rtl" ? 1 : -1));
              touch.current = null;
            }}>
            {monthDays.map(({ date, inMonth }) => {
              const events = eventsByDate.get(date) ?? [];
              const holiday = getHolidaysForDate(date)[0];
              const selected = date === selectedDate;
              return (
                <button key={date} type="button" aria-label={date} data-outside={!inMonth}
                  aria-pressed={selected} aria-current={date === todayIso ? "date" : undefined}
                  title={holiday?.titleAr} onClick={() => setSelectedDate(date)}>
                  <span className={styles.number}>
                    {selected && <DateFlower />}
                    {Number(date.slice(-2))}
                  </span>
                  <span className={styles.markers} aria-hidden="true">
                    {holiday && <Star className={styles.star} size={10} />}
                    {events.slice(0, 2).map(event => (
                      <i key={event.id} className={styles.dot} style={{ backgroundColor: event.color }} />
                    ))}
                    {taskDates.has(date) && <i className={styles.dash} />}
                  </span>
                </button>
              );
            })}
          </div>
          <div className={styles.legend}>
            <span><i className={styles.dot} /> موعد</span>
            <span><i className={styles.dash} /> مهمة</span>
            <span><Star className={styles.star} size={12} /> مناسبة</span>
          </div>
        </section>
      )}

      {(view === "month" || view === "day") && (
        <section className={styles.agenda}>
          <Link className="index-link" href={"/planner/daily?date="+selectedDate}>خطّة هذا اليوم ←</Link>
          <div className={styles.dateHeading}>
            <Sticker name="calendar" />
            <div aria-live="polite">
              <h2>{formatDateLocalized(selectedDate, locale, { weekday: "long", day: "numeric", month: "long" })}</h2>
              {profile.showHijri && <p>{getHijriDate(selectedDate, locale, profile.hijriOffsetDays)}</p>}
            </div>
            {prayerTimes && (
              <button type="button" onClick={() => setShowPrayers(!showPrayers)} aria-expanded={showPrayers}>
                الصلوات <ChevronDown size={16} className={showPrayers ? "rotate-180" : ""} />
              </button>
            )}
          </div>
          {view === "day" && (
            <Input type="date" aria-label="اختيار التاريخ" value={selectedDate} onChange={e => e.target.value && setSelectedDate(e.target.value)} />
          )}
          {showPrayers && prayerTimes && (
            <div className={styles.prayers}>
              {Object.entries(PRAYERS).map(([key, label]) => (
                <div key={key}>
                  {label}
                  <bdi dir="ltr">{prayerTimes[key as keyof typeof PRAYERS]}</bdi>
                </div>
              ))}
            </div>
          )}

          {dayHolidays.map(h => (
            <div key={h.id} className={styles.holiday}>
              <Sticker name={h.kind === "islamic" ? "lantern" : "tulips"} className="size-10" />
              {h.titleAr}
            </div>
          ))}
          {agenda.length === 0 ? (
            <button className={styles.quiet} type="button" onClick={openEvent}>
              <Sticker name="tea" className="size-16" />
              <span>يوم هادئ بلا مواعيد<small>أضيفي موعدًا لهذا اليوم</small></span>
              <Plus size={18} />
            </button>
          ) : (
            <div className={styles.timeline}>
              {agenda.map(({ time, event, task }) => (
                <div key={event?.id ?? task?.id} className={styles.entry}>
                  <time>{time === "24:00" ? "مرن" : time || "طوال اليوم"}</time>
                  <div style={{ borderColor: event?.color ?? "var(--primary)" }}>
                    {event ? (
                      <>
                        <button type="button" onClick={()=>editEvent(event)}><strong>{event.title}</strong> · {event.rrule?"تعديل السلسلة":tr("تعديل")}</button>
                        {!event.allDay && <small>حتى {event.endAt.slice(11, 16)}</small>}
                        {event.prayerAnchor && <small>صلاة {PRAYERS[event.prayerAnchor]}</small>}
                        {event.description && <p>{event.description}</p>}
                      </>
                    ) : task && (
                      <button type="button" aria-pressed={task.status === "completed"} onClick={() => {
                        const done = task.status === "completed";
                        upsertItem("tasks", { ...task, status: done ? "todo" : "completed", completedAt: done ? undefined : new Date().toISOString() });
                      }}>
                        <span>{task.status === "completed" && <Check size={13} />}</span>
                        {task.title}
                      </button>
                    )}
                  </div>
                  {event && deleteEventButton(event)}
                </div>
              ))}
            </div>
          )}

          {view === "month" && otherHolidays.length > 0 && (
            <div className={styles.occasions}>
              <h3>{dayHolidays.length ? "مناسبات أخرى هذا الشهر" : "مناسبات الشهر"}</h3>
              {otherHolidays.map(h => (
                <button key={h.id} type="button" onClick={() => setSelectedDate(h.date)}>
                  <Star className={styles.star} size={13} />
                  <b>{Number(h.date.slice(-2))}</b>
                  {h.titleAr}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {view === "week" && (
        <section aria-label="أيام الأسبوع" className={styles.week}>
          {weekDates.map(date => {
            const events = eventsByDate.get(date) ?? [];
            const holidays = getHolidaysForDate(date);
            return (
              <button key={date} type="button" data-selected={date === selectedDate} onClick={() => openDay(date)}>
                <span className={styles.stamp}>
                  {formatDateLocalized(date, locale, { weekday: "short" })}
                  <strong>{Number(date.slice(-2))}</strong>
                </span>
                <span>
                  {holidays.map(h => <span key={h.id} className="block text-primary">{h.titleAr}</span>)}
                  {events.map(event => (
                    <span key={event.id} className="block border-s-2 ps-2" style={{ borderColor: event.color }}>
                      {event.allDay ? "طوال اليوم" : event.startAt.slice(11, 16)} · {event.title}
                    </span>
                  ))}
                  {taskDates.has(date) && <span className="block text-success">مهام هذا اليوم</span>}
                  {!events.length && !holidays.length && !taskDates.has(date) && <span className="text-muted">بلا مواعيد</span>}
                </span>
                <ChevronLeft size={16} className="ms-auto shrink-0 text-muted ltr:rotate-180" />
              </button>
            );
          })}
        </section>
      )}

      {view === "agenda" && (
        !sortedEvents.some(e=>e.startAt.startsWith(String(year))) ? (
          <EmptyState title="أجندتكِ فارغة" description="أضيفي موعدًا أو استوردي ملف ICS." action={<Button onClick={openEvent} size="sm">{tr("موعد جديد")}</Button>} />
        ) : (
          <div className={styles.timeline}>
            {sortedEvents.filter(e=>e.startAt.startsWith(String(year))).map(event => (
              <div key={event.id+event.startAt} className={styles.entry}>
                <div style={{ borderColor: event.color }}>
                  <button type="button" onClick={() => openDay(event.startAt.slice(0, 10))}>
                    <strong>{event.title}</strong>
                  </button>
                  <small>{formatDateLocalized(event.startAt.slice(0, 10), locale)} · {event.allDay ? "طوال اليوم" : event.startAt.slice(11, 16)}</small>
                </div>
                {deleteEventButton(event)}
              </div>
            ))}
          </div>
        )
      )}

      {view === "year" && (
        <section aria-label="شهور السنة" className={styles.year}>
          {MONTH_SCENES.map((scene, index) => {
            const prefix = `${year}-${String(index + 1).padStart(2, "0")}`;
            const count = sortedEvents.filter(e => e.startAt.startsWith(prefix)).length;
            return (
              <button key={scene} type="button" aria-pressed={month === index + 1}
                onClick={() => { changeMonth(index + 1 - month); setView("month"); }}>
                <img src={diaryImage(scene)} alt="" loading="lazy" />
                <strong>{formatMonthName(index + 1, locale)}</strong>
                <small>{count ? `المواعيد (${count})` : "بلا مواعيد"}</small>
              </button>
            );
          })}
        </section>
      )}

      <div className={styles.files}>
        <button type="button" onClick={() => {
          downloadBlob(exportEventsToICS(data.calendarEvents), "my2027-calendar.ics", "text/calendar;charset=utf-8");
          notify("تم تصدير التقويم (ICS).");
        }}>
          <Download size={15} /> تصدير ICS
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}><Upload size={15} /> استيراد ICS</button>
        <input ref={fileRef} type="file" accept=".ics,text/calendar" hidden onChange={handleImportICS} />
      </div>

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={editing?"تعديل الموعد":"موعد جديد"}>
        <form onChange={()=>setWarning("")} onSubmit={saveEvent} className="space-y-3.5">
          <Field label="العنوان"><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="التاريخ"><Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.allDay} onChange={(e) => setForm({ ...form, allDay: e.target.checked })} />
            طوال اليوم
          </label>
          {!form.allDay ? (
            <div className="grid grid-cols-2 gap-2">
              <Field label="من"><Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field>
              <Field label="إلى"><Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></Field>
            </div>
          ) : null}
          <Field label="التكرار" hint={editing?.rrule?"تعديل الموعد يشمل السلسلة كاملة.":undefined}>
            <Select value={form.rrule} onChange={e=>setForm({...form,rrule:e.target.value,isBirthday:form.isBirthday&&!!e.target.value})}>
              <option value="">{tr("مرة واحدة")}</option><option value="FREQ=DAILY">{tr("يومي")}</option><option value="FREQ=WEEKLY">{tr("أسبوعي")}</option><option value="FREQ=MONTHLY">{tr("شهري")}</option><option value="FREQ=YEARLY">{tr("سنوي")}</option>
            </Select>
          </Field>
          <Field label="ربط بصلاة (اختياري)">
            <Select value={form.prayerAnchor} onChange={(e) => setForm({ ...form, prayerAnchor: e.target.value as typeof form.prayerAnchor })}>
              <option value="">دون ربط</option>
              <option value="fajr">الفجر</option>
              <option value="dhuhr">الظهر</option>
              <option value="asr">العصر</option>
              <option value="maghrib">المغرب</option>
              <option value="isha">العشاء</option>
            </Select>
          </Field>
          <fieldset className={styles.eventTypes}>
            <legend>نوع الموعد</legend>
            {EVENT_TYPES.map(({ key, label, art, color }) => (
              <button key={key} type="button" aria-pressed={form.category === key}
                onClick={() => setForm({ ...form, category: key, isBirthday: key === "birthday", rrule:key==="birthday"?"FREQ=YEARLY":form.rrule, color })}>
                <Sticker name={art} className="size-10" />{label}
              </button>
            ))}
          </fieldset>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="لون الموعد">
            {["#3E6250", "#1E4D40", "#6B5878", "#2C4E68", "#A65C43", "#9F5E6B", "#B69148"].map(c => (
              <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                className="grid size-7 place-items-center rounded-full text-white" aria-label={c}
                aria-pressed={form.color === c} style={{ backgroundColor: c }}>
                {form.color === c && <Check size={16} />}
              </button>
            ))}
          </div>
          <Field label="ملاحظة"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="min-h-[64px]" /></Field>
          {warning&&<p role="alert" className="text-danger">يتعارض مع {warning}</p>}
          <Button type="submit" className="w-full">{warning?"حفظ رغم التعارض":"حفظ الموعد"}</Button>
        </form>
      </BottomSheet>
    </div>
  );
}
