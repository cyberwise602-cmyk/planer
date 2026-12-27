"use client";
import { addDays } from "@/lib/domain/dates";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Card, Field, Input, PageHeader, ProgressBar, Select } from "@/components/ui/Primitives";
import { DEFAULT_2027_CHALLENGES } from "@/lib/constants";
import { formatMonthName, toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";

export default function ChallengesPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [title, setTitle] = useState("");
  const [action, setAction] = useState("");
  const [duration, setDuration] = useState("30");
  const todayIso = toISODate(new Date(),profile.timezone);

  async function addCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("challenges", {
      id: uid(),
      userId: profile.id,
      year: profile.activeYear,
      title: title.trim(),
      description: "",
      durationDays: Number(duration) || 30,
      dailyAction: action.trim() || "خطوة يومية مرنة",
      startDate: todayIso,
      reflection: "",
      isCustom: true,
      entries: {},
      createdAt: now,
      updatedAt: now,
    });
    setTitle("");
    setAction("");
    notify("تم إنشاء التحدي.");
  }

  async function activateMonthly(c: (typeof DEFAULT_2027_CHALLENGES)[number]) {
    const now = new Date().toISOString();
    await upsertItem("challenges", {
      id: `ch-${profile.activeYear}-${c.month}`,
      userId: profile.id,
      year: profile.activeYear,
      month: c.month,
      title: c.titleAr,
      description: c.titleEn,
      durationDays: new Date(profile.activeYear,c.month,0).getDate(),
      dailyAction: c.action,
      startDate: `${profile.activeYear}-${String(c.month).padStart(2, "0")}-01`,
      reflection: "",
      isCustom: false,
      entries: {},
      createdAt: now,
      updatedAt: now,
    });
    notify(`تم تفعيل تحدي ${formatMonthName(c.month, "ar")}.`);
  }

  return (
    <div className="space-y-4">
      <PageHeader title="تحدّياتي" subtitle="اختاري تحدّيًا يناسب وقتك من أسبوع إلى ٩٠ يومًا." />

      <Card>
        <form onSubmit={addCustom} className="grid gap-2">
          <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان تحدٍ جديد..." className="sm:col-span-2" />
          <Select value={duration} onChange={(e) => setDuration(e.target.value)}>
            <option value="7">7 أيام</option>
            <option value="14">14 يومًا</option>
            <option value="30">30 يومًا</option>
            <option value="90">90 يومًا</option>
          </Select>
          <Button type="submit"><Plus className="h-4 w-4" />إنشاء</Button>
          <Field label="الخطوة اليومية" className="sm:col-span-4">
            <Input value={action} onChange={(e) => setAction(e.target.value)} placeholder="مثال: 15 دقيقة قراءة يوميًا" />
          </Field>
        </form>
      </Card>

      {data.challenges.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-ink">تحدياتك المفعّلة</h2>
          {data.challenges.map((ch) => {
            const completedCount = Object.values(ch.entries).filter((v) => v === "completed").length;
            const pct = Math.min(100, Math.round((completedCount / Math.max(1, ch.durationDays)) * 100));
            const todayState = ch.entries[todayIso];
            const outside=todayIso<ch.startDate||todayIso>=addDays(ch.startDate,ch.durationDays);
            return (
              <Card key={ch.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm">{ch.title}</h3>
                    <p className="text-xs text-muted">{ch.dailyAction} • {completedCount}/{ch.durationDays} يومًا</p>
                  </div>
                  <button type="button" onClick={() => removeItem("challenges", ch.id, true)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                </div>
                <ProgressBar value={pct} />
                <div className="grid grid-cols-7 gap-1">{Array.from({length:Math.min(90,ch.durationDays)},(_,i)=>{
                  const day=addDays(ch.startDate,i);
                  return <button key={day} disabled={day>todayIso} title={day} aria-label={day} aria-pressed={ch.entries[day]==="completed"} className="rounded-xl min-h-10 bg-surface-alt aria-pressed:bg-primary aria-pressed:text-primary-text disabled:opacity-50" onClick={()=>upsertItem("challenges",{...ch,entries:{...ch.entries,[day]:ch.entries[day]==="completed"?"skipped":"completed"}})}>{ch.entries[day]==="rest"?"☾":i+1}</button>
                })}</div>
                <p className="text-xs text-muted">من {ch.startDate} إلى {addDays(ch.startDate,ch.durationDays-1)}</p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={outside}
                    variant={todayState === "completed" ? "primary" : "secondary"}
                    onClick={() => upsertItem("challenges", { ...ch, entries: { ...ch.entries, [todayIso]: todayState === "completed" ? "skipped" : "completed" } })}
                  >
                    {todayState === "completed" ? "تم اليوم ✓" : "تسجيل اليوم"}
                  </Button>
                  <Button
                    size="sm"
                    disabled={outside}
                    variant={todayState === "rest" ? "primary" : "outline"}
                    onClick={() => upsertItem("challenges", { ...ch, entries: { ...ch.entries, [todayIso]: "rest" } })}
                  >
                    يوم راحة
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : null}

      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-ink">مقترحات {profile.activeYear} (قابلة للتخصيص)</h2>
        <div className="grid gap-2">
          {DEFAULT_2027_CHALLENGES.map((c) => {
            const exists = data.challenges.some((x) => x.id === `ch-${profile.activeYear}-${c.month}`);
            return (
              <div key={c.month} className="rounded-2xl border border-line bg-bg p-3 flex flex-col justify-between gap-2">
                <div>
                  <Badge>{formatMonthName(c.month, "ar")}</Badge>
                  <p className="font-bold text-sm mt-1">{c.titleAr}</p>
                  <p className="text-xs text-muted">{c.action}</p>
                </div>
                <Button size="sm" variant={exists ? "ghost" : "secondary"} disabled={exists} onClick={() => activateMonthly(c)}>
                  {exists ? "مفعّل ✓" : "تفعيل"}
                </Button>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
