"use client";
import { useLabel } from "@/i18n/labels";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Pencil } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { useFolio, PhotoButton, Decoration } from "@/components/planner/FolioPage";
import { Sticker, diaryImage } from "@/components/ui/DiaryArt";
import { BottomSheet, Button, Field, Input, Tabs, Textarea } from "@/components/ui/Primitives";
import { triggerCelebration } from "@/components/ui/CelebrationHost";
import { daysInYear, toISODate } from "@/lib/domain/dates";
import { planningDate, scenes } from "@/lib/domain/planner";
import { uid } from "@/lib/utils";

const ideas = [
  "كتاب جديد",
  "نبتة صغيرة",
  "نزهة فجر",
  "أكلة جديدة",
  "رسالة شكر",
  "يوم بلا هاتف",
  "لقاء صديقة",
  "صورة عائلية",
  "ترتيب غرفتي",
  "هواية جديدة",
  "مكان جديد",
  "لفتة طيبة",
  "يوم لنفسي",
  "أول ادّخار",
  "تعلّم مهارة",
  "هدية بسيطة",
  "ألبوم صور",
  "مشروع صغير",
  "مشية طويلة",
  "مساعدة شخص",
  "لقاء عائلي",
  "وصفة جدّتي",
  "تحدّي أسبوع",
  "وقت للتأمّل",
  "مغامرة صغيرة",
];

export default function MyYear() {
  const { profile } = useApp();
  const [year, set] = useState(profile.activeYear);
  React.useEffect(() => {
    const y = Number(new URLSearchParams(location.search).get("year"));
    if (y >= 2026 && y <= 2031 && Number.isInteger(y)) set(y);
  }, []);
  return <Year key={year} year={year} />;
}
function Year({ year }: { year: number }) {
  const tr = useLabel();
  const { profile, data, upsertItem, notify } = useApp();
  const [book, save] = useFolio("cover-" + year);
  const [tab, setTab] = useState("open");
  const [editing, edit] = useState(false);
  const [index, pick] = useState(-1);
  const [day, select] = useState(planningDate(year, toISODate(new Date(), profile.timezone)));
  const bingo = book.bingo ?? ideas.map((title) => ({ title, done: false }));
  const moments = book.moments ?? {};
  const fields = book.reflections ?? {};
  const done = bingo.filter((b) => b.done).length;
  const lines = [
    ...Array.from({ length: 5 }, (_, i) => [i * 5, 1]),
    ...Array.from({ length: 5 }, (_, i) => [i, 5]),
    [0, 6],
    [4, 4],
  ];
  const wins = lines.filter(([base, step]) => [0, 1, 2, 3, 4].every((i) => bingo[base + i * step].done)).length;
  const goals = data.goals.filter((g) => g.year === year && ["active", "paused", "draft"].includes(g.status));
  const planner = data.plannerYears.find((p) => p.year === year);
  const count = data.tasks.filter(
    (t) => !t.deletedAt && t.status === "completed" && (t.completedAt || t.dueDate)?.startsWith(String(year)),
  ).length;
  const cat = count >= 50 ? "grateful" : count >= 20 ? "excited" : count >= 5 ? "happy" : "calm";
  const prompts =
    tab === "open"
      ? [
          ["memory", tr("أحلى ذكرى من") + " " + (year - 1)],
          ["lesson", "درس آخذه معي"],
          ["leave", "ما أتركه خلفي"],
          ["wish", tr("أمنيتي الأولى لعام") + " " + year],
          ["welcome", "أفتح قلبي لـ…"],
        ]
      : [
          ["proud", "أجمل ما حقّقته"],
          ["next", tr("أول خطوة لعام") + " " + (year + 1)],
        ];
  return (
    <div className="space-y-5">
      <section className="book-cover">
        <img src={diaryImage(book.scene || "wishes")} alt="" />
        <div>
          {book.photo ? (
            <img className="book-portrait" alt="" src={book.photo} />
          ) : (
            <Sticker name="bow" className="size-14" />
          )}
          <h1>
            {tr("مفكّرة")} {book.name || profile.fullName || tr("أحلامي")}
          </h1>
          <strong>{year}</strong>
          <button className="index-link" onClick={() => edit(true)}>
            <Pencil size={14} />
            {tr("تخصيص الغلاف")}
          </button>
        </div>
      </section>
      <BottomSheet open={editing} onClose={() => edit(false)} title="غلافي" sticker="bow">
        <div className="space-y-4">
          <Field label="الاسم على الغلاف">
            <Input
              value={book.name ?? profile.fullName}
              maxLength={32}
              onChange={(e) => save({ name: e.target.value })}
            />
          </Field>
          <div className="spread">
            <PhotoButton onPhoto={(photo) => save({ photo })} />
            {book.photo && <button onClick={() => save({ photo: "" })}>{tr("إزالة الصورة")}</button>}
          </div>
          <div className="cover-picker">
            {scenes.map((scene, i) => (
              <button
                key={scene}
                aria-pressed={scene === (book.scene || "wishes")}
                onClick={() => save({ scene })}
              >
                <img src={diaryImage(scene)} alt={"غلاف " + (i + 1)} />
              </button>
            ))}
          </div>
          <Button className="w-full" onClick={() => edit(false)}>
            {tr("تمّ")}
          </Button>
        </div>
      </BottomSheet>
      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { key: "open", label: "البدايات" },
          { key: "bingo", label: "بينغو" },
          { key: "day", label: "فرحة يومية" },
          { key: "next", label: "نهاية العام" },
        ]}
      />
      <div key={tab} className="page-turn space-y-4">
        {tab === "open" && (
          <div className="folio-card flex items-center gap-4">
            <Sticker name={cat} className="size-16" />
            <div>
              <b>{tr("رفيقتي لوزة")}</b>
              <p className="text-sm">
                {count} {tr("مهمة منجزة")} ·{" "}
                {count >= 50
                  ? tr("كبرت لوزة معكِ!")
                  : tr("المرحلة القادمة عند") +
                    " " +
                    (count >= 20 ? 50 : count >= 5 ? 20 : 5) +
                    " " +
                    tr("مهمة")}
              </p>
            </div>
          </div>
        )}
        {(tab === "open" || tab === "next") && (
          <>
            <h2 className="album-heading">
              {tab === "open"
                ? tr("وداعًا") + " " + (year - 1) + " · " + tr("أهلًا") + " " + year
                : tr("قبل نهاية") + " " + year}
            </h2>
            {prompts.map(([key, label]) => (
              <Field key={key} label={label}>
                <Textarea
                  className="paper-ruled"
                  value={fields[key] ?? ""}
                  onChange={(e) => save({ reflections: { ...fields, [key]: e.target.value } })}
                />
              </Field>
            ))}
            {tab === "open" && <Decoration id={"opening-" + year} />}
          </>
        )}
        {tab === "bingo" && (
          <>
            <div className="spread">
              <h2 className="album-heading">
                {tr("بينغو")} {year}
              </h2>
              <b>
                {done}/25 · {wins} {tr("خطوط")}
              </b>
            </div>
            <div className="bingo">
              {bingo.map((cell, i) => (
                <button key={i} aria-pressed={cell.done} onClick={() => pick(i)}>
                  {cell.done && <Check size={16} />}
                  {cell.title === ideas[i] ? tr(cell.title) : cell.title}
                </button>
              ))}
            </div>
            <p className="text-sm text-muted">
              {tr("اختاري خانة لتعديل تحدّيها أو تسجيل إنجازه. أكملي صفًا أو عمودًا أو قطرًا.")}
            </p>
            <BottomSheet open={index >= 0} title="تحدّي بينغو" onClose={() => pick(-1)} sticker="target">
              {index >= 0 && (
                <form
                  className="space-y-4"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget);
                    const title = String(form.get("name")).trim();
                    if (!title) return;
                    const completed = form.has("done");
                    if (completed && !bingo[index].done) triggerCelebration();
                    await save({
                      bingo: bingo.map((cell, i) =>
                        i === index
                          ? {
                              title: cell.title === ideas[i] && title === tr(cell.title) ? cell.title : title,
                              done: completed,
                            }
                          : cell,
                      ),
                    });
                    pick(-1);
                  }}
                >
                  <Input
                    required
                    name="name"
                    maxLength={32}
                    defaultValue={
                      bingo[index].title === ideas[index] ? tr(bingo[index].title) : bingo[index].title
                    }
                  />
                  <label className="flex gap-2">
                    <input name="done" type="checkbox" defaultChecked={bingo[index].done} />
                    {tr("حقّقته")}
                  </label>
                  <Button className="w-full" type="submit">
                    حفظ
                  </Button>
                </form>
              )}
            </BottomSheet>
          </>
        )}
        {tab === "day" && (
          <>
            <h2 className="album-heading">
              {Object.keys(moments).length} / {daysInYear(year)} {tr("لحظة جميلة")}
            </h2>
            <Input
              type="date"
              min={year + "-01-01"}
              max={year + "-12-31"}
              value={day}
              onChange={(e) => {
                if (e.target.validity.valid && e.target.value) select(e.target.value);
              }}
            />
            <form
              key={day}
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const text = String(new FormData(e.currentTarget).get("moment")).trim();
                const next = { ...moments };
                if (text) next[day] = text;
                else delete next[day];
                save({ moments: next });
                notify(text ? tr("حُفظت لحظتكِ") : tr("حُذفت اللحظة"));
              }}
            >
              <Textarea placeholder={tr("ما الذي أسعدكِ اليوم؟")} name="moment" defaultValue={moments[day]} />
              <Button type="submit">{tr("حفظ اللحظة")}</Button>
            </form>
            {Object.entries(moments)
              .sort()
              .reverse()
              .map(([d, text]) => (
                <button className="folio-card w-full text-start" key={d} onClick={() => select(d)}>
                  <small className="text-primary">{d}</small>
                  <p>{text}</p>
                </button>
              ))}
          </>
        )}
        {tab === "next" && (
          <>
            <Link className="index-link" href={"/planner/yearly?date=" + year + "-12-31"}>
              {tr("قائمة التجارب")} · {planner?.bucketList.filter((i) => !i.done).length ?? 0} {tr("متبقية")} ←
            </Link>
            <h2 className="album-heading">
              {tr("أهداف أحملها إلى")} {year + 1}
            </h2>
            {!goals.length && <p>{tr("لا توجد أهداف معلّقة.")}</p>}
            {goals.map((g) => {
              const copied = data.goals.some((copy) => copy.parentGoalId === g.id && copy.year === year + 1);
              return (
                <div className="spread folio-card" key={g.id}>
                  {g.title}
                  <Button
                    size="sm"
                    disabled={copied}
                    onClick={async () => {
                      const now = new Date().toISOString();
                      await upsertItem("goals", {
                        ...g,
                        id: uid(),
                        createdAt: now,
                        parentGoalId: g.id,
                        year: year + 1,
                        startDate: undefined,
                        deadline: year + 1 + "-12-31",
                        quarter: undefined,
                        periodTargets: {},
                        status: "active",
                        milestones: g.milestones.map((m) => ({ ...m, id: uid(), dueDate: undefined })),
                      });
                      notify(tr("نُسخ الهدف مع الاحتفاظ بالأصل."));
                    }}
                  >
                    {copied ? tr("تم النقل") : tr("نسخ")}
                  </Button>
                </div>
              );
            })}
          </>
        )}
      </div>
      <div className="spread">
        <Link className="index-link" href={"/planner/yearly?date=" + year + "-01-01"}>
          {tr("خطة العام")}
        </Link>
        <Link className="index-link" href={"/print-planner?year=" + year}>
          {tr("طباعة المفكرة")}
        </Link>
      </div>
    </div>
  );
}
