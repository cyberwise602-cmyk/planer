"use client";
import { useLabel } from "@/i18n/labels";
import { useApp } from "@/context/AppContext";
import React, { useState } from "react";
import { Paper } from "@/components/planner/FolioPage";
import { diaryImage, Sticker } from "@/components/ui/DiaryArt";
import { Button, Select } from "@/components/ui/Primitives";
import { occurrences, scenes, tints } from "@/lib/domain/planner";
import { formatMonthName } from "@/lib/domain/dates";
import { notebooks } from "@/lib/domain/notebooks";
import { PrivacyGate } from "@/components/layout/PrivacyGate";

export default function PrintPlanner() {
  const tr = useLabel();
  const { profile, data } = useApp();
  const [year, set] = useState(profile.activeYear);
  const [privatePages, toggle] = useState(false);
  React.useEffect(() => {
    const y = Number(new URLSearchParams(location.search).get("year"));
    if (y >= 2026 && y <= 2031 && Number.isInteger(y)) set(y);
  }, []);
  const book = data.folioPages.find((p) => p.id === "cover-" + year);
  const annual = data.plannerYears.find((p) => p.year === year);
  const events = occurrences(data.calendarEvents, year + "-01-01", year + "-12-31");
  const pages = data.folioPages.filter((p) => p.id.includes("-" + year) && p.scraps?.length);
  return (
    <div className="print-book space-y-5">
      <div className="no-print space-y-3">
        <div className="spread">
          <Select
            aria-label="سنة الطباعة"
            className="w-auto"
            value={year}
            onChange={(e) => set(Number(e.target.value))}
          >
            {[2026, 2027, 2028, 2029, 2030, 2031].map((y) => (
              <option key={y}>{y}</option>
            ))}
          </Select>
          <Button onClick={() => window.print()}>{tr("طباعة أو حفظ PDF")}</Button>
        </div>
        <label className="flex gap-2">
          <input type="checkbox" checked={privatePages} onChange={(e) => toggle(e.target.checked)} />
          {tr("إدراج يومياتي ودفاتري الشخصية، بما فيها سجلات الصحة")}
        </label>
      </div>
      <div className="book-cover">
        <img alt="" src={diaryImage(book?.scene || "wishes")} />
        <div>
          {book?.photo ? (
            <img className="book-portrait" alt="" src={book.photo} />
          ) : (
            <Sticker name="bow" className="size-14" />
          )}
          <h1>
            {tr("مفكّرة")} {book?.name || profile.fullName}
          </h1>
          <strong>{year}</strong>
        </div>
      </div>
      <h2 className="album-heading">{tr("رؤيتي وأهداف العام")}</h2>
      <p>
        {annual?.wordOfYear} {annual?.visionStatement}
      </p>
      {data.goals
        .filter((g) => g.year === year)
        .map((g) => (
          <article key={g.id}>
            <b>{g.title}</b> · {g.deadline}
            <p>{g.firstStep}</p>
            {Object.entries(g.periodTargets ?? {}).map(([d, t]) => (
              <p key={d}>
                {d} · {t}
              </p>
            ))}
          </article>
        ))}
      {[
        ...(annual?.wishes27 ?? []),
        ...(annual?.bucketList ?? []),
        ...(annual?.spiritualGoals ?? []),
        ...(book?.bingo ?? []).map((b) => ({ ...b, text: b.title })),
      ].map((b, i) => (
        <p key={i}>
          {b.done ? "✓" : "○"} {b.text}
        </p>
      ))}
      {Object.values(book?.reflections ?? {}).map((v, i) => (
        <p key={i}>{v}</p>
      ))}
      {pages
        .filter((p) => p.id.endsWith(String(year)))
        .map((p) => (
          <Paper key={p.id} page={p} />
        ))}
      {scenes.map((scene, i) => {
        const m = year + "-" + String(i + 1).padStart(2, "0");
        const q = i % 3 === 0 ? year + "-Q" + (1 + i / 3) : "";
        const entries = [
          ...events
            .filter((e) => e.startAt.startsWith(m))
            .map((e) => [e.startAt.slice(0, 10), e.allDay ? "" : e.startAt.slice(11, 16), e.title]),
          ...data.tasks
            .filter((t) => !t.deletedAt && t.dueDate?.startsWith(m))
            .map((t) => [t.dueDate!, t.dueTime || "", (t.status === "completed" ? "✓ " : "○ ") + t.title]),
          ...Object.entries(book?.moments ?? {})
            .filter(([d]) => d.startsWith(m))
            .map(([d, v]) => [d, "♥", v]),
        ].sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));
        return (
          <section key={m} className="space-y-3">
            <div
              className="month-divider"
              style={
                {
                  "--month-tint": data.folioPages.find((p) => p.id === "monthly-" + m)?.tint || tints[i],
                } as React.CSSProperties
              }
            >
              <img src={diaryImage(scene)} alt="" />
            </div>
            <h2 className="album-heading">
              {formatMonthName(i + 1, profile.preferredLanguage)} {year}
            </h2>
            {data.periodPlans
              .filter((p) => p.periodKey.startsWith(m) || p.periodKey === q)
              .sort((a, b) => a.periodKey.localeCompare(b.periodKey))
              .map((p) => (
                <article key={p.id} className="folio-card">
                  <b>
                    {p.periodKey} ·{" "}
                    {{ daily: "يوم", weekly: "أسبوع", monthly: "شهر", quarterly: "ربع" }[p.planType]}
                  </b>
                  {p.budget > 0 && (
                    <p>
                      {p.budget} {p.currency}
                    </p>
                  )}
                  {[
                    ...p.intentions,
                    ...p.priorities,
                    ...p.spiritualGoals,
                    p.dailyNote,
                    p.mealNotes,
                    p.exerciseNotes,
                    p.personalAppointment,
                    p.reflection,
                  ]
                    .filter(Boolean)
                    .map((s, j) => (
                      <p key={j}>{s}</p>
                    ))}
                  {p.timeBlocks.map((b) => (
                    <p key={b.id}>
                      {b.start} – {b.end} · {b.title}
                    </p>
                  ))}
                </article>
              ))}
            <ul>
              {entries.map(([d, t, v], j) => (
                <li key={j} className="hairline-b py-2">
                  <bdi>
                    {d} {t}
                  </bdi>{" "}
                  · {v}
                </li>
              ))}
            </ul>
            {pages
              .filter((p) => p.id.includes("-" + m) || (q && p.id.endsWith(q)))
              .map((p) => (
                <article key={p.id}>
                  <p>{p.id.slice(p.id.indexOf("-") + 1)}</p>
                  <Paper page={p} />
                </article>
              ))}
          </section>
        );
      })}
      {annual?.annualReflection && <p>{annual.annualReflection}</p>}
      {privatePages && (
        <PrivacyGate moduleKey="journal">
          <section>
            <h2 className="album-heading">{tr("دفاتري ويوميّاتي")}</h2>
            {data.journalEntries
              .filter((j) => j.entryDate.startsWith(String(year)))
              .map((j) => (
                <article key={j.id}>
                  <b>
                    {j.entryDate} · {j.title}
                  </b>
                  <p>{j.content}</p>
                </article>
              ))}
            {data.lifeRecords
              .filter((r) => r.date.startsWith(String(year)))
              .map((r) => (
                <article className="folio-card" key={r.id}>
                  <b>
                    {notebooks.find((n) => n.id === r.section)?.title} · {r.title} · {r.date}
                  </b>
                  {Object.entries(r.values).map(([k, v]) => (
                    <p key={k}>
                      {k} · {v}
                    </p>
                  ))}
                  {r.photo && <img alt="" src={r.photo} className="max-h-40" />}
                </article>
              ))}
          </section>
        </PrivacyGate>
      )}
    </div>
  );
}
