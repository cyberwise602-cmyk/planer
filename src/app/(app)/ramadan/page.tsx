"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check, ChevronLeft, Download, Heart, MapPin, Moon,
  Pencil, Plus, Printer, Sparkles, Star, Sunrise, Sunset,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BottomSheet, Button, Field, Input, Select, Textarea } from "@/components/ui/Primitives";
import { diaryImage, Sticker, type StickerName } from "@/components/ui/DiaryArt";
import { addDays, formatDateLocalized, getRamadanStatus, getWeekdayLabels, parseISODate, toISODate } from "@/lib/domain/dates";
import { calculatePrayerTimes } from "@/lib/domain/prayer";
import { generateRamadanImsakiya } from "@/lib/domain/hijri";
import { downloadBlob, uid } from "@/lib/utils";
import type { RamadanPlan } from "@/types/models";
import styles from "./ramadan.module.css";

const sections = [
  ["overview", "الصيام", "lantern"],
  ["imsakiya", "الإمساكية", "calendar"],
  ["meals", "المائدة", "bowl"],
  ["last10", "الليالي", "beads"],
  ["eid", "العيد", "bag"],
  ["memories", "ذكرياتي", "camera"],
] as const;

const fastingLabels = { fasted: "صمتُ", excused: "بعذر", not_recorded: "لم أسجّل", intended: "نويت الصيام" };

function countdown(days: number) {
  if (days === 1) return "باقي يوم واحد";
  if (days === 2) return "باقي يومان";
  return `باقي ${days} ${days <= 10 ? "أيام" : "يومًا"}`;
}

function Heading({ art, children }: { art: StickerName; children: React.ReactNode }) {
  return <h2 className={styles.heading}><Sticker name={art} />{children}</h2>;
}

function AddField({ label, value, onChange, onAdd }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onAdd: (text: string) => void;
}) {
  return (
    <form className={styles.row} onSubmit={event => {
      event.preventDefault();
      if (!value.trim()) return;
      onAdd(value.trim());
      onChange("");
    }}>
      <Input aria-label={label} placeholder={label} value={value} onChange={e => onChange(e.target.value)} />
      <Button type="submit" disabled={!value.trim()} aria-label={`إضافة · ${label}`}><Plus size={19} /></Button>
    </form>
  );
}

export default function RamadanPage() {
  const { profile, preferences, data, updatePreferences, upsertItem, notify } = useApp();
  const todayIso = toISODate(new Date(), profile.timezone);
  const status = getRamadanStatus(preferences.ramadanStartDate, preferences.ramadanDurationDays, todayIso);
  const [tab, setTab] = useState<typeof sections[number][0]>("overview");
  const [editingDates, setEditingDates] = useState(false);
  const [groceryInput, setGroceryInput] = useState("");
  const [familyInput, setFamilyInput] = useState("");
  const [eidInput, setEidInput] = useState("");
  const [selectedDay, setSelectedDay] = useState<number>();
  const mealDay = Math.min(selectedDay ?? (status.currentDay || 1), preferences.ramadanDurationDays);
  const [mealType, setMealType] = useState<"iftarMeals" | "suhoorMeals">("iftarMeals");
  const [mealText, setMealText] = useState("");
  const [memoryText, setMemoryText] = useState("");

  const existing = data.ramadanPlans.find((r) => r.year === 2027);
  const plan: RamadanPlan = existing ?? {
    id: "ramadan-2027",
    userId: profile.id,
    year: 2027,
    startDate: preferences.ramadanStartDate,
    durationDays: preferences.ramadanDurationDays,
    intentions: [],
    iftarMeals: [],
    suhoorMeals: [],
    groceryList: [],
    budget: 0,
    currency: profile.preferredCurrency,
    familyActivities: [],
    lastTenNights: Array.from({ length: 10 }, (_, i) => ({ id: `l10-${21 + i}`, night: 21 + i, intention: "", done: false })),
    eidPrep: [],
    memories: [],
    postReflection: "",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const times = useMemo(() => {
    try {
      return calculatePrayerTimes(todayIso, profile.latitude, profile.longitude, profile.timezone, preferences.prayerSettings);
    } catch {
      return null;
    }
  }, [todayIso, profile.latitude, profile.longitude, profile.timezone, preferences.prayerSettings]);

  const imsakiya = useMemo(() => {
    try {
      return generateRamadanImsakiya(
        preferences.ramadanStartDate,
        preferences.ramadanDurationDays,
        profile.latitude,
        profile.longitude,
        profile.timezone,
        preferences.prayerSettings
      );
    } catch {
      return [];
    }
  }, [
    preferences.ramadanStartDate,
    preferences.ramadanDurationDays,
    profile.latitude,
    profile.longitude,
    profile.timezone,
    preferences.prayerSettings,
  ]);

  function exportImsakiyaPng() {
    if (!imsakiya.length || typeof document === "undefined") return;
    const width = 1080;
    const rowH = 38;
    const headerH = 190;
    const height = headerH + imsakiya.length * rowH + 90;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#FAF7F2";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#1E4D40";
    ctx.fillRect(0, 0, width, 128);

    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText(`إمساكية رمضان ${plan.year} — ${profile.city}`, width / 2, 62);
    ctx.fillStyle = "#E8D5A8";
    ctx.font = "22px sans-serif";
    ctx.fillText(`تقديرية بدءًا من ${preferences.ramadanStartDate} · MY 2027`, width / 2, 102);

    const cols = [
      { label: "اليوم", x: 990 },
      { label: "التاريخ", x: 830 },
      { label: "الإمساك", x: 640 },
      { label: "الفجر", x: 495 },
      { label: "المغرب", x: 325 },
      { label: "العشاء", x: 150 },
    ];
    ctx.fillStyle = "#1E4D40";
    ctx.font = "bold 21px sans-serif";
    cols.forEach((c) => ctx.fillText(c.label, c.x, 168));

    imsakiya.forEach((r, idx) => {
      const y = headerH + idx * rowH;
      if (idx % 2 === 0) {
        ctx.fillStyle = "#F0ECE2";
        ctx.fillRect(40, y - 24, width - 80, rowH);
      }
      ctx.fillStyle = "#1E2620";
      ctx.font = "20px sans-serif";
      ctx.fillText(`${r.ramadanDay}`, cols[0].x, y);
      ctx.fillText(r.dateIso, cols[1].x, y);
      ctx.fillText(r.imsak, cols[2].x, y);
      ctx.fillStyle = "#1E4D40";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(r.fajr, cols[3].x, y);
      ctx.fillStyle = "#9A6B2F";
      ctx.fillText(r.maghrib, cols[4].x, y);
      ctx.fillStyle = "#1E2620";
      ctx.font = "20px sans-serif";
      ctx.fillText(r.isha, cols[5].x, y);
    });

    canvas.toBlob((blob) => {
      if (!blob) return notify("تعذّر إنشاء الصورة.", "error");
      downloadBlob(blob, `imsakiya-ramadan-${plan.year}.png`, "image/png");
      notify("تم تجهيز صورة الإمساكية.");
    });
  }

  async function save(patch: Partial<RamadanPlan>) {
    await upsertItem("ramadanPlans", { ...plan, ...patch, updatedAt: new Date().toISOString() });
  }

  const city = profile.city === "Algiers" ? "الجزائر العاصمة" : profile.city;
  const fasting = new Map(data.fastingEntries.filter(f => f.fastType === "ramadan").map(f => [f.entryDate, f]));
  const ramadanDays = Array.from({ length: preferences.ramadanDurationDays }, (_, i) => ({
    day: i + 1,
    date: addDays(preferences.ramadanStartDate, i),
  }));

  const firstColumn = (parseISODate(status.startDate).getDay() - profile.firstDayOfWeek + 7) % 7 + 1;
  const weekdays = getWeekdayLabels(profile.firstDayOfWeek);
  const count = (state: "fasted" | "excused") => ramadanDays.filter(d => fasting.get(d.date)?.status === state).length;
  const displayDate = (iso: string) => formatDateLocalized(iso, "ar", { day: "numeric", month: "long" });
  const meals = [
    ...plan.iftarMeals.map(m => ({ ...m, type: "إفطار" })),
    ...(plan.suhoorMeals ?? []).map(m => ({ ...m, type: "سحور" })),
  ].sort((a, b) => a.day - b.day);

  async function cycleFasting(dateIso: string) {
    const cur = fasting.get(dateIso);
    const next = cur?.status === "fasted" ? "excused" : cur?.status === "excused" ? "not_recorded" : "fasted";
    const now = new Date().toISOString();
    await upsertItem("fastingEntries", {
      ...cur,
      id: cur?.id || uid(),
      userId: profile.id,
      entryDate: dateIso,
      fastType: "ramadan",
      status: next,
      createdAt: cur?.createdAt || now,
      updatedAt: now,
    });
  }

  return (
    <div className={styles.ramadan} data-night={preferences.ramadanThemeEnabled}>
      <div className={styles.top}>
        <Link href="/spiritual"><ChevronLeft size={17} className="rtl:rotate-180" />روحانياتي</Link>
        <button role="switch" aria-checked={preferences.ramadanThemeEnabled}
          onClick={() => updatePreferences({ ramadanThemeEnabled: !preferences.ramadanThemeEnabled })}>
          <Sparkles size={16} aria-hidden="true" /> ثيم رمضان <span />
        </button>
      </div>

      <header className={styles.cover}>
        <div className={styles.scene}>
          <img src={diaryImage(preferences.ramadanThemeEnabled ? "evening" : "dusk")} alt="" fetchPriority="high" />
          <div className={styles.arch}>
            <div aria-hidden="true"><Star size={10} /><Moon size={26} /><Star size={10} /></div>
            <h1><span className="sr-only">وضع </span>رمضان {plan.year}</h1>
            <strong>
              {status.phase === "before"
                ? countdown(status.daysUntilStart)
                : status.phase === "during" ? `اليوم ${status.currentDay} من رمضان` : "تقبّل الله طاعاتكِ"}
            </strong>
            <button onClick={() => setEditingDates(true)} aria-haspopup="dialog" title="تعديل بداية رمضان وعدد الأيام">
              {status.phase === "before" ? "البداية المتوقعة" : "بداية الشهر"} {displayDate(status.startDate)}
              <Pencil size={13} aria-hidden="true" />
            </button>
          </div>
        </div>
        {times && (
          <div className={styles.times}>
            <div><span><MapPin size={14} />مواقيت اليوم</span><b>{city}</b></div>
            <div><span><Sunrise size={16} />الفجر</span><time dir="ltr">{times.fajr}</time></div>
            <div><span><Sunset size={16} />المغرب</span><time dir="ltr">{times.maghrib}</time></div>
          </div>
        )}
      </header>

      <BottomSheet open={editingDates} onClose={() => setEditingDates(false)} title="تاريخ رمضان">
        <form className={styles.dates} onSubmit={async e => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const startDate = String(form.get("startDate"));
          const durationDays = form.get("duration") === "29" ? 29 : 30;
          await updatePreferences({ ramadanStartDate: startDate, ramadanDurationDays: durationDays });
          await save({ startDate, durationDays });
          setEditingDates(false);
        }}>
          <p>التاريخ تقديري. يمكنكِ تعديله بعد الإعلان الرسمي لرؤية الهلال في بلدكِ.</p>
          <Field label="أول يوم صيام">
            <Input type="date" name="startDate" required defaultValue={status.startDate} />
          </Field>
          <Field label="عدد أيام رمضان">
            <Select name="duration" defaultValue={preferences.ramadanDurationDays}>
              <option value="29">29 يومًا</option>
              <option value="30">30 يومًا</option>
            </Select>
          </Field>
          <Button type="submit"><Check size={18} />حفظ التاريخ</Button>
        </form>
      </BottomSheet>

      <div className={styles.sections} role="group" aria-label="أقسام رمضان">
        {sections.map(([id, label, art]) => (
          <button key={id} aria-pressed={tab === id} aria-controls="ramadan-content" onClick={() => setTab(id)}>
            <Sticker name={art} />{label}
          </button>
        ))}
      </div>

      <div id="ramadan-content" className={styles.content}>
        {tab === "overview" && (
          <section>
            <div className={styles.line}>
              <h2>سجلّ الصيام</h2>
              <button className={styles.range} onClick={() => setEditingDates(true)} aria-haspopup="dialog">
                {displayDate(status.startDate)} – {displayDate(status.endDate)} <Pencil size={13} />
              </button>
            </div>
            <div className={styles.legend} role="status">
              <span><Moon size={15} />صمتُ <b>{count("fasted")}</b></span>
              <span><Heart size={15} />بعذر <b>{count("excused")}</b></span>
              <span><Star size={14} />لم أسجّل</span>
            </div>
            <div className={styles.calendar}>
              {weekdays.map(day => <span key={day}>{day}</span>)}
              {ramadanDays.map(({ date, day }) => {
                const state = fasting.get(date)?.status ?? "not_recorded";
                const Icon = state === "fasted" ? Moon : state === "excused" ? Heart : Star;
                return (
                  <button key={date} data-state={state}
                    style={day === 1 ? { gridColumnStart: firstColumn } : undefined}
                    aria-current={date === todayIso ? "date" : undefined}
                    aria-label={`${day} رمضان، ${displayDate(date)}، ${fastingLabels[state]}`}
                    onClick={() => cycleFasting(date)}>
                    <Icon size={13} aria-hidden="true" />{day}
                  </button>
                );
              })}
            </div>
            <p className={styles.hint}>اضغطي على اليوم لتغيير حالته بين «صمتُ» و«بعذر» و«لم أسجّل».</p>
          </section>
        )}

        {tab === "imsakiya" && (
          <section className={styles.timetable}>
            <h2>إمساكية رمضان {plan.year} · {city}</h2>
            <p>المواقيت تقديرية حسب موقعكِ، والإمساك هنا قبل الفجر بعشر دقائق.</p>
            {imsakiya.length ? <>
              <div className={styles.actions}>
                <Button variant="secondary" onClick={exportImsakiyaPng}><Download size={17} />صورة PNG</Button>
                <Button variant="outline" onClick={() => window.print()}><Printer size={17} />طباعة / PDF</Button>
              </div>
              <div className={styles.scroll}>
                <table aria-label="مواقيت شهر رمضان">
                  <thead>
                    <tr>{["رمضان", "التاريخ", "إمساك", "الفجر", "المغرب", "العشاء"].map(label => <th scope="col" key={label}>{label}</th>)}</tr>
                  </thead>
                  <tbody>
                    {imsakiya.map(row => (
                      <tr key={row.dateIso} aria-current={row.dateIso === todayIso ? "date" : undefined}>
                        <th scope="row">{row.ramadanDay} <small>{row.weekdayAr}</small></th>
                        <td><time dir="ltr" dateTime={row.dateIso}>{row.dateIso.slice(5).split("-").reverse().join("/")}</time></td>
                        {[row.imsak, row.fajr, row.maghrib, row.isha].map((value, i) => <td key={i} dir="ltr">{value}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </> : <p role="status">تعذّر حساب المواقيت. راجعي إعدادات الموقع والصلاة.</p>}
          </section>
        )}

        {tab === "meals" && <>
          <section className={styles.paper}>
            <Heading art="tea">الإفطار والسحور</Heading>
            <div className={styles.row}>
              <Select aria-label="الوجبة" value={mealType} onChange={e => setMealType(e.target.value === "iftarMeals" ? "iftarMeals" : "suhoorMeals")}>
                <option value="iftarMeals">الإفطار</option>
                <option value="suhoorMeals">السحور</option>
              </Select>
              <Select aria-label="يوم رمضان" value={mealDay} onChange={e => setSelectedDay(Number(e.target.value))}>
                {ramadanDays.map(({ day }) => <option key={day} value={day}>{day} رمضان</option>)}
              </Select>
            </div>
            <AddField label="اسم الطبق" value={mealText} onChange={setMealText}
              onAdd={meal => save({ [mealType]: [...(plan[mealType] ?? []), { id: uid(), day: mealDay, meal }] })} />
            {meals.map(m => <p className={styles.entry} key={m.id}><b>{m.day} رمضان · {m.type}</b><bdi>{m.meal}</bdi></p>)}
          </section>
          <section className={styles.paper}>
            <Heading art="basket">مشتريات رمضان</Heading>
            <Field label={`ميزانية رمضان (${plan.currency})`}>
              <Input type="number" min="0" value={plan.budget || ""} placeholder="0" onChange={e => save({ budget: Math.max(0, Number(e.target.value)) })} />
            </Field>
            <AddField label="قائمة المشتريات" value={groceryInput} onChange={setGroceryInput}
              onAdd={item => save({ groceryList: [...plan.groceryList, { id: uid(), item, done: false }] })} />
            {plan.groceryList.map(g => (
              <label className={styles.task} key={g.id}>
                <input type="checkbox" checked={g.done}
                  onChange={() => save({ groceryList: plan.groceryList.map(x => x.id === g.id ? { ...x, done: !x.done } : x) })} />
                <span>{g.item}</span>
              </label>
            ))}
          </section>
        </>}

        {tab === "last10" && (
          <section className={styles.paper}>
            <Heading art="quran">العشر الأواخر</Heading>
            {plan.lastTenNights.filter(n => n.night <= preferences.ramadanDurationDays).map(n => (
              <div key={n.id} className={styles.night}>
                <label>
                  <input type="checkbox" checked={n.done}
                    onChange={() => save({ lastTenNights: plan.lastTenNights.map(x => x.id === n.id ? { ...x, done: !x.done } : x) })} />
                  ليلة {n.night}
                </label>
                <Input aria-label={`نيّة ليلة ${n.night}`} value={n.intention}
                  onChange={e => save({ lastTenNights: plan.lastTenNights.map(x => x.id === n.id ? { ...x, intention: e.target.value } : x) })}
                  placeholder="نيّة أو دعاء لهذه الليلة" />
              </div>
            ))}
          </section>
        )}

        {tab === "eid" && (["familyActivities", "eidPrep"] as const).map(key => {
          const family = key === "familyActivities";
          return (
            <section key={key} className={styles.paper}>
              <Heading art={family ? "tulips" : "bag"}>{family ? "أنشطة عائلية" : "تحضيرات العيد"}</Heading>
              <AddField label={family ? "نشاط مع العائلة" : "قائمة تجهيزات العيد"}
                value={family ? familyInput : eidInput} onChange={family ? setFamilyInput : setEidInput}
                onAdd={text => save({ [key]: [...plan[key], { id: uid(), text, done: false }] })} />
              {plan[key].map(item => (
                <label key={item.id} className={styles.task}>
                  <input type="checkbox" checked={item.done}
                    onChange={() => save({ [key]: plan[key].map(x => x.id === item.id ? { ...x, done: !x.done } : x) })} />
                  <span>{item.text}</span>
                </label>
              ))}
            </section>
          );
        })}

        {tab === "memories" && (
          <section className={styles.paper}>
            <Heading art="letter">ذكرياتي الرمضانية</Heading>
            <AddField label="لحظة أحبّ أن أتذكّرها" value={memoryText} onChange={setMemoryText}
              onAdd={text => save({ memories: [...plan.memories, { id: uid(), day: status.currentDay || 1, text }] })} />
            {plan.memories.map(m => <p key={m.id} className={styles.entry}><b>{m.day} رمضان</b><bdi>{m.text}</bdi></p>)}
            <Field label="تأمّل بعد رمضان" hint="يُحفظ تلقائيًا">
              <Textarea value={plan.postReflection} onChange={e => save({ postReflection: e.target.value })}
                placeholder="ما العادات الطيبة التي أرغب في الاستمرار عليها؟" rows={5} />
            </Field>
          </section>
        )}
      </div>
    </div>
  );
}
