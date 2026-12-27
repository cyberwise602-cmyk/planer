"use client";
import { useLabel } from "@/i18n/labels";

import React, { useState } from "react";
import Link from "next/link";
import { Check, CalendarPlus, Pin, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { PhotoButton, useFolio } from "@/components/planner/FolioPage";
import { Sticker } from "@/components/ui/DiaryArt";
import { BottomSheet, Button, Field, Input, PageHeader, Select, Textarea } from "@/components/ui/Primitives";
import { formatMonthName, toISODate } from "@/lib/domain/dates";
import { notebooks, notebookSummary, schoolTypes } from "@/lib/domain/notebooks";
import { planningDate, taskFor } from "@/lib/domain/planner";
import { uid } from "@/lib/utils";
import type { LifeRecord } from "@/types/models";

export default function Notebooks() {
  const tr = useLabel();
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [prefs, save] = useFolio("notebooks");
  const pins = prefs.pins ?? [];
  const [id, open] = useState("");
  React.useEffect(() => open(new URLSearchParams(location.search).get("book") ?? ""), []);
  const [draft, edit] = useState<LifeRecord | null>(null);
  const [query, search] = useState("");
  const [year, change] = useState(profile.activeYear);
  const ordered = notebooks.slice().sort((a, b) => Number(pins.includes(b.id)) - Number(pins.includes(a.id)));
  const book = ordered.find((b) => b.id === id);
  const date = planningDate(year, toISODate(new Date(), profile.timezone));
  const rows = data.lifeRecords
    .filter((r) => r.section === id && r.date.startsWith(String(year)))
    .sort((a, b) => a.date.localeCompare(b.date));
  function choose(key: string) {
    open(key);
    search("");
    window.history.replaceState(window.history.state, "", key ? "/collections?book=" + key : "/collections");
  }
  function create(d = date) {
    const now = new Date().toISOString();
    edit({
      id: uid(),
      section: id,
      date: d,
      userId: profile.id,
      title: "",
      values: id === "school" ? { النوع: schoolTypes[0] } : {},
      done: false,
      createdAt: now,
      updatedAt: now,
    });
  }
  if (!book)
    return (
      <div className="space-y-5">
        <PageHeader
          title="دفاتري الشخصيّة"
          subtitle="اختاري دفتركِ وثبّتيه هنا ليبقى في المقدّمة."
          backHref="/more"
        />
        <Input
          type="search"
          aria-label={tr("البحث في الدفاتر")}
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder={tr("دراسة، وصفات، رحلة…")}
        />
        <div className="book-list">
          {ordered
            .filter((b) =>
              [b.title, b.subject, ...b.fields, ...(b.id === "school" ? schoolTypes : [])]
                .flatMap((text) => [text, tr(text)])
                .join(" ")
                .toLowerCase()
                .includes(query.trim().toLowerCase()),
            )
            .map((b) => (
              <button key={b.id} onClick={() => choose(b.id)}>
                <Sticker name={b.art} className="size-16" />
                <span>
                  {pins.includes(b.id) && <Pin className="inline" size={14} />} {tr(b.title)}
                </span>
                <small>{tr(b.subject)}</small>
              </button>
            ))}
        </div>
      </div>
    );
  const pinned = pins.includes(id);
  function patch(key: string, value: string) {
    if (draft) edit({ ...draft, values: { ...draft.values, [key]: value } });
  }
  async function schedule(r: LifeRecord) {
    const key = "notebook-" + r.id;
    const existing = data.calendarEvents.find((e) => e.id === key);
    const time = r.values["الوقت"]?.slice(0, 5);
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return notify("تحقّقي من الوقت.", "warning");
    const finish = time
      ? new Date(Date.parse(r.date + "T" + time + ":00Z") + 3600000).toISOString().slice(0, 19)
      : r.date + "T23:59:59";
    await upsertItem("calendarEvents", {
      ...existing,
      id: key,
      userId: profile.id,
      title: r.title,
      description: "",
      category: "personal",
      color: "#B83F63",
      startAt: r.date + "T" + (time || "00:00") + ":00",
      endAt: finish,
      allDay: !time,
      timezone: profile.timezone,
      isBirthday: false,
      rrule:
        id === "occasions"
          ? "FREQ=YEARLY"
          : id === "school" && r.values["النوع"] === "حصة"
            ? "FREQ=WEEKLY"
            : undefined,
      notes: "",
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    notify("نُسخ العنوان والتاريخ إلى التقويم.");
  }
  return (
    <div className="space-y-4 page-turn">
      <div className="spread">
        <button className="index-link" onClick={() => choose("")}>
          → {tr("دفاتري")}
        </button>
        <button
          className="index-link"
          aria-pressed={pinned}
          onClick={() => save({ pins: pinned ? pins.filter((p) => p !== id) : [...pins, id] })}
        >
          <Pin size={16} />
          {pinned ? tr("إلغاء التثبيت") : tr("تثبيت")}
        </button>
      </div>
      <div className="album-link">
        <Sticker name={book.art} className="size-16" />
        <div>
          {tr(book.title)}
          <small>{notebookSummary(id, rows)}</small>
        </div>
      </div>
      <div className="spread">
        <Select
          aria-label={tr("السنة")}
          className="w-auto"
          value={year}
          onChange={(e) => change(Number(e.target.value))}
        >
          {[2026, 2027, 2028, 2029, 2030, 2031].map((y) => (
            <option key={y}>{y}</option>
          ))}
        </Select>
        <Button onClick={() => create()}>
          <Plus size={18} />
          {tr(book.subject)}
        </Button>
      </div>
      {id === "school" && (
        <div className="folio-card space-y-2">
          <p>سجّلي مواعيد العطل والامتحانات حسب إعلان مؤسّستكِ.</p>
          <div className="flex flex-wrap gap-2">
            {schoolTypes.slice(3).map((type) => (
              <Button
                size="sm"
                variant="secondary"
                key={type}
                onClick={() => {
                  create();
                  edit((r) => r && { ...r, title: tr(type), values: { النوع: type } });
                }}
              >
                {tr(type)}
              </Button>
            ))}
          </div>
          {year === 2027 && (
            <details>
              <summary className="index-link">العطل والاختبارات الفصلية في الجزائر</summary>
              <ul className="space-y-2 py-3">
                {[
                  ["2027-01-03", "العودة من عطلة الشتاء"],
                  ["2027-03-02", "اختبارات الفصل الثاني · 2 و3 و4 و7 و8 مارس"],
                  ["2027-03-18", "عطلة الربيع مساءً إلى صباح 4 أفريل"],
                  ["2027-05-09", "اختبارات الرابعة متوسط إلى 11 ماي"],
                  ["2027-05-09", "اختبارات الثالثة ثانوي إلى 13 ماي"],
                  ["2027-05-23", "اختبارات بقية المستويات إلى 27 ماي"],
                ].map(([d, title]) => (
                  <li key={title}>
                    <button
                      className="text-start"
                      onClick={() => {
                        create(d);
                        edit(
                          (r) =>
                            r && {
                              ...r,
                              title,
                              values: { النوع: title.includes("عطلة") ? "عطلة مدرسية" : "اختبار" },
                            },
                        );
                      }}
                    >
                      <bdi>{d}</bdi> · {title} ＋
                    </button>
                  </li>
                ))}
              </ul>
              <a
                href="https://www.aps.dz/algerie/education-et-technologie/muvl2ulo-وزارة-التربية-تعلن-عن-رزنامة-الاختبارات-الفصلية-والعطل-المدرسية-للسنة-الدراسية-2026-2027"
                target="_blank"
                rel="noreferrer"
                className="text-xs underline"
              >
                رزنامة وزارة التربية عبر وكالة الأنباء الجزائرية
              </a>
            </details>
          )}
          <Link className="index-link" href="/focus">
            بدء جلسة مراجعة ←
          </Link>
        </div>
      )}
      {id === "glow" && (
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 12 }, (_, i) => {
            const m = year + "-" + String(i + 1).padStart(2, "0");
            const item = rows.find((r) => r.date.startsWith(m));
            return (
              <Button
                variant={item ? "primary" : "secondary"}
                key={m}
                onClick={() => (item ? edit(item) : create(m + "-01"))}
              >
                {formatMonthName(i + 1, profile.preferredLanguage)}
              </Button>
            );
          })}
        </div>
      )}
      {rows.length > 3 && (
        <Input
          aria-label="تصفية"
          placeholder="ابحثي داخل الدفتر…"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      )}
      {rows
        .filter((r) => [r.title, ...Object.values(r.values)].join(" ").includes(query))
        .map((r) => (
          <article className="folio-card space-y-2" key={r.id}>
            <div className="spread">
              <button className="index-link" onClick={() => edit(r)}>
                {r.title} · تعديل
              </button>
              <time>{r.date}</time>
            </div>
            {r.photo && <img className="max-h-52 rounded-xl" src={r.photo} alt={r.title} />}
            {Object.entries(r.values)
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <p className="whitespace-pre-wrap" key={k}>
                  <b>{tr(k)}</b> · {v}
                </p>
              ))}
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                size="sm"
                variant={r.done ? "primary" : "secondary"}
                aria-pressed={r.done}
                onClick={() => upsertItem("lifeRecords", { ...r, done: !r.done })}
              >
                <Check size={15} />
                {r.done ? "تمّ" : "إنجاز"}
              </Button>
              <button className="index-link" onClick={() => schedule(r)}>
                <CalendarPlus size={16} />
                {tr("نسخ للتقويم")}
              </button>
              <button
                className="index-link"
                onClick={() => {
                  upsertItem("tasks", taskFor(profile.id, r.title, r.date));
                  notify("أُضيفت المهمة");
                }}
              >
                + مهمة
              </button>
              <button
                className="touch-target text-danger ms-auto"
                aria-label="حذف"
                onClick={() => removeItem("lifeRecords", r.id, true)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </article>
        ))}
      <BottomSheet open={!!draft} title={tr(book.title)} sticker={book.art} onClose={() => edit(null)}>
        {draft && (
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!draft.title.trim()) return;
              await upsertItem("lifeRecords", draft);
              change(Number(draft.date.slice(0, 4)));
              edit(null);
              search("");
            }}
          >
            <Field label={book.subject}>
              <Input required value={draft.title} onChange={(e) => edit({ ...draft, title: e.target.value })} />
            </Field>
            <Field label="التاريخ">
              <Input
                required
                min="2026-01-01"
                max="2031-12-31"
                type="date"
                value={draft.date}
                onChange={(e) => edit({ ...draft, date: e.target.value })}
              />
            </Field>
            {book.fields.map((k) => {
              const numeric = /العلامة|المعامل|الميزانية|التكلفة|التسبيق|المدّخر|بالدينار|تقييمي/.test(k);
              const value = draft.values[k] || "";
              return (
                <Field label={k} key={k}>
                  {k === "النوع" ? (
                    <Select value={value} onChange={(e) => patch(k, e.target.value)}>
                      {schoolTypes.map((t) => (
                        <option key={t} value={t}>
                          {tr(t)}
                        </option>
                      ))}
                    </Select>
                  ) : /التحضير|المكونات|المراجعة|الحقيبة|المستلزمات/.test(k) ? (
                    <Textarea value={value} onChange={(e) => patch(k, e.target.value)} />
                  ) : (
                    <Input
                      type={
                        numeric ? "number" : k === "الوقت" ? "time" : k === "تاريخ العودة" ? "date" : "text"
                      }
                      step={numeric ? "any" : undefined}
                      min={k === "المعامل" ? 1 : numeric ? 0 : undefined}
                      max={k === "العلامة من 20" ? 20 : k === "تقييمي من 5" ? 5 : undefined}
                      value={value}
                      onChange={(e) => patch(k, e.target.value)}
                    />
                  )}
                </Field>
              );
            })}
            <PhotoButton onPhoto={(photo) => edit((prev) => prev && { ...prev, photo })} />
            {draft.photo && (
              <button type="button" onClick={() => edit({ ...draft, photo: undefined })}>
                {tr("إزالة الصورة")}
              </button>
            )}
            <Button className="w-full" type="submit">
              حفظ
            </Button>
          </form>
        )}
      </BottomSheet>
    </div>
  );
}
