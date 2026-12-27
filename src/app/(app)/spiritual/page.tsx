"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { Button, Input, SectionHeader } from "@/components/ui/Primitives";
import { diaryImage, Sticker } from "@/components/ui/DiaryArt";
import { calculatePrayerTimes, getNextPrayerInfo } from "@/lib/domain/prayer";
import { ISLAMIC_OCCASIONS_2027 } from "@/lib/constants";
import { VERIFIED_ADHKAR, type VerifiedAdhkarCategory } from "@/lib/domain/quran";
import { toISODate } from "@/lib/domain/dates";
import { getHijriDayInfo } from "@/lib/domain/hijri";
import { uid } from "@/lib/utils";

/**
 * Calm, respectful Spiritual Space — Deep Emerald & Antique Gold accents,
 * understated geometric rosette, zero competitive worship scoring.
 */
export default function SpiritualHubPage() {
  const { profile, preferences, data, upsertItem, removeItem, notify } = useApp();
  const todayIso = toISODate(new Date(), profile.timezone);
  const hijriToday = getHijriDayInfo(todayIso, profile.hijriOffsetDays);
  const [now, setNow] = useState(() => new Date());
  React.useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const prayers = React.useMemo(() => {
    try {
      return calculatePrayerTimes(todayIso, profile.latitude, profile.longitude, profile.timezone, preferences.prayerSettings);
    } catch {
      return null;
    }
  }, [todayIso, profile.latitude, profile.longitude, profile.timezone, preferences.prayerSettings]);
  const next = prayers && getNextPrayerInfo(prayers, now, profile.timezone);
  const [makeup,setMakeup]=useState(todayIso);
  const madeUp=data.fastingEntries.filter(f=>f.fastType==="makeup"&&f.status==="fasted"&&f.entryDate.startsWith(String(profile.activeYear)));
  const tools = [
    ["/spiritual/prayers", "mat", "مواقيت الصلاة"], ["/spiritual/adhkar", "mosque", "الأذكار"],
    ["/spiritual/tasbih", "beads", "المسبحة"], ["/spiritual/quran", "quran", "ورد القرآن"],
    ["/spiritual/dua", "ink", "دفتر الدعاء"], ["/ramadan", "lantern", "رمضان"],
  ] as const;
  const [charityDesc, setCharityDesc] = useState("");
  const [charityAmt, setCharityAmt] = useState("");

  async function incrementDhikr(key: string, category: VerifiedAdhkarCategory, target: number) {
    const existing = data.adhkarProgress.find(
      (a) => a.entryDate === todayIso && a.category === category && a.dhikrKey === key
    );
    const nextCount = Math.min(target, (existing?.completedCount || 0) + 1);
    const now = new Date().toISOString();
    await upsertItem("adhkarProgress", {
      id: existing?.id || `adh-${todayIso}-${category}-${key}`,
      userId: profile.id,
      entryDate: todayIso,
      category,
      dhikrKey: key,
      completedCount: nextCount,
      targetCount: target,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    });
  }

  return (
    <div className="space-y-6 pb-4">
      <div className="spread">
        <h1 className="hub-title">روحانيّاتي</h1>
        <span className="text-xs text-muted">{hijriToday.formattedAr}</span>
      </div>
      <Link className="prayer-window" href="/spiritual/prayers">
        <img alt="" src={diaryImage("dusk")}/>
        <div>
          <span>{profile.city === "Algiers" ? "الجزائر العاصمة" : profile.city}</span>
          <strong>{next ? `${next.labelAr} ${next.time}` : "مواقيت الصلاة"}</strong>
          <span>{next?.countdownAr || "عرض اليوم"}</span>
        </div>
      </Link>
      {/* Hijri Sunnah Occasions Banner */}
      {hijriToday.occasionsAr.length > 0 ? (
        <section className="rounded-2xl bg-primary/10 border border-primary/30 px-4 py-3 space-y-1">
          <p className="text-[11px] font-semibold text-primary">
            {hijriToday.formattedAr}
          </p>
          {hijriToday.occasionsAr.map((occ) => (
            <p key={occ} className="text-xs text-ink leading-relaxed">
              • {occ}
            </p>
          ))}
        </section>
      ) : null}

      <nav className="spiritual-tools" aria-label="العبادات">
        {tools.map(([href, art, title]) => <Link href={href} key={href}>
          <Sticker name={art} />{title}
        </Link>)}
      </nav>

      <details className="folio-card space-y-3">
        <summary className="font-bold cursor-pointer">قضاء الصيام · {madeUp.length} أيام في {profile.activeYear}</summary>
        <div className="flex gap-2"><Input aria-label="يوم القضاء" type="date" value={makeup} max={todayIso} onChange={e=>setMakeup(e.target.value)}/>
        <Button disabled={!makeup||makeup>todayIso||data.fastingEntries.some(f=>f.entryDate===makeup&&f.status==="fasted")} onClick={async()=>{
          const now=new Date().toISOString();
          await upsertItem("fastingEntries",{id:"makeup-"+makeup,entryDate:makeup,userId:profile.id,fastType:"makeup",status:"fasted",createdAt:now,updatedAt:now});
          notify("حُفظ يوم القضاء");
        }}>صمتُ</Button></div>
        {madeUp.map(r=><div className="spread" key={r.id}><time>{r.entryDate}</time><button onClick={()=>removeItem("fastingEntries",r.id,true)}>إزالة</button></div>)}
      </details>
      {/* Quiet Adhkar Tap List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <SectionHeader title="مختارات من أذكار اليوم" withDot />
          <Link href="/spiritual/adhkar" className="text-xs font-bold text-primary hover:underline">
            كل الأذكار ←
          </Link>
        </div>
        <div className="divide-y divide-ink/8">
          {VERIFIED_ADHKAR.slice(0, 6).map((d) => {
            const prog = data.adhkarProgress.find((a) => a.entryDate === todayIso && a.category === d.category && a.dhikrKey === d.key);
            const count = prog?.completedCount || 0;
            const done = count >= d.target;
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => incrementDhikr(d.key, d.category, d.target)}
                className="flex w-full items-center justify-between gap-3 py-3 text-start cursor-pointer active:opacity-80"
              >
                <div className="min-w-0">
                  <p className="font-editorial text-[17px] text-ink leading-relaxed">{d.textAr}</p>
                  <p className="text-[10px] text-muted">{d.reference}</p>
                </div>
                <span
                  className={`shrink-0 flex h-10 min-w-[54px] items-center justify-center rounded-full px-2 text-xs font-semibold tabular-nums ${
                    done ? "bg-primary text-primary-text" : "bg-surface-alt text-primary"
                  }`}
                >
                  {count}/{d.target}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Private Charity Note */}
      <section className="space-y-2.5">
        <SectionHeader title="سجل صدقة خاص" withDot />
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!charityDesc.trim() && !charityAmt) return;
            const now = new Date().toISOString();
            await upsertItem("charityEntries", {
              id: uid(),
              userId: profile.id,
              entryDate: todayIso,
              amount: charityAmt ? Number(charityAmt) : undefined,
              currency: profile.preferredCurrency,
              kind: "sadaqah",
              description: charityDesc.trim() || "صدقة",
              isRamadan: false,
              createdAt: now,
              updatedAt: now,
            });
            setCharityDesc("");
            setCharityAmt("");
            notify("حُفظ السجل بخصوصية.");
          }}
          className="flex gap-2"
        >
          <Input value={charityDesc} onChange={(e) => setCharityDesc(e.target.value)} placeholder="وصف مختصر..." className="flex-1" />
          <Input type="number" min="0" value={charityAmt} onChange={(e) => setCharityAmt(e.target.value)} placeholder="مبلغ" className="w-20" />
          <Button type="submit" size="sm" >حفظ</Button>
        </form>
      </section>

      <section className="space-y-2">
        <SectionHeader title="مناسبات 2027 (تقديرية)" withDot />
        <div className="divide-y divide-ink/7 text-xs">
          {ISLAMIC_OCCASIONS_2027.map((o) => (
            <div key={o.key} className="flex items-center justify-between py-2 gap-2">
              <span className="text-ink">{o.note}</span>
              <span className="text-muted tabular-nums shrink-0">{o.date}</span>
            </div>
          ))}
        </div>
        <div className="text-center pt-1">
          <Link href="/ramadan" className="text-xs font-medium text-primary hover:underline">الانتقال إلى موسم رمضان ←</Link>
        </div>
      </section>
    </div>
  );
}
