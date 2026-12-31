"use client";

import React, { useState } from "react";
import { Plus, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui/Primitives";
import { useApp } from "@/context/AppContext";
import { toISODate, addDays } from "@/lib/domain/dates";
import { clockFor } from "@/lib/domain/reminder-timeline";
import { getReminderSchedule, PRAYER_LABELS_AR } from "@/lib/domain/reminders";
import type { ReminderKind, SmartReminder } from "@/types/models";
import { reminderKinds, ReminderIcon } from "./ReminderIcon";
import { Switch, TestAlert } from "./NotificationCenter";
import { playGentleChime } from "./alerts";

export const weekdays = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const prayerKeys = Object.keys(PRAYER_LABELS_AR) as (keyof typeof PRAYER_LABELS_AR)[];
const optionStyle = "min-h-11 rounded-2xl text-xs font-bold bg-surface text-muted border border-line aria-pressed:bg-primary aria-pressed:border-primary aria-pressed:text-primary-text";
const kinds = Object.keys(reminderKinds) as ReminderKind[];

function toggle<T>(list: T[], value: T) {
  return list.includes(value) ? list.filter(x => x !== value) : [...list, value];
}

export function ReminderEditor({ initial, close }: {
  initial: SmartReminder;
  close: () => void;
}) {
  const { upsertItem, removeItem, notify, preferences, profile, data } = useApp();
  const today = toISODate(new Date(), profile.timezone);
  const editing = data.reminders.find(r => r.id === initial.id);
  const [draft, setDraft] = useState<SmartReminder>(() => ({
    ...initial,
    onceDate: initial.onceDate || addDays(today, 1),
    times: initial.times?.length ? initial.times : ["09:00"],
    prayers: initial.prayers?.length ? initial.prayers : prayerKeys,
    daysOfWeek: initial.daysOfWeek.length ? initial.daysOfWeek : [0, 1, 2, 3, 4, 5, 6],
    intervalMinutes: initial.intervalMinutes ?? 60, activeStart: initial.activeStart ?? "08:00",
    activeEnd: initial.activeEnd ?? "21:00", prayerOffsetMinutes: initial.prayerOffsetMinutes ?? -10,
  }));
  const [saving, setSaving] = useState(false);
  const patch = (changes: Partial<SmartReminder>) => setDraft(prev => ({ ...prev, ...changes }));
  const { scheduleType, daysOfWeek, times = [], prayers = [], soundEnabled } = draft;
  const interval = scheduleType === "interval";
  const prayer = scheduleType === "prayer";
  const once = scheduleType === "once";
  const [{ next }] = getReminderSchedule([{ ...draft, enabled: true, snoozedUntil: undefined }], new Date(), profile, preferences.prayerSettings, preferences.notificationSettings);
  const error = once && (!draft.onceDate || !(clockFor(profile.timezone)(draft.onceDate, times[0]) > Date.now())) ? "اختاري تاريخًا ووقتًا في المستقبل."
    : once && !next ? "هذا الموعد ضمن ساعات الهدوء. اختاري وقتًا آخر."
    : !once && !daysOfWeek.length ? "اختاري يومًا واحدًا على الأقل."
    : interval && (!draft.activeStart || !draft.activeEnd || draft.activeStart >= draft.activeEnd) ? "اختاري وقت نهاية بعد وقت البداية."
    : prayer && !prayers.length ? "اختاري صلاة واحدة على الأقل."
    : scheduleType === "fixed_times" && (!times.length || times.includes("") || new Set(times).size !== times.length) ? "اختاري أوقاتًا صحيحة ومختلفة."
    : "";

  function currentRecord(): SmartReminder {
    return {
      ...draft,
      lastTriggeredKey: editing?.lastTriggeredKey,
      title: draft.title.trim() || reminderKinds[draft.kind].label,
      message: draft.message.trim() || "حان موعد تذكيرك.",
      snoozedUntil: undefined,
      linkPath: draft.kind === initial.kind ? initial.linkPath : reminderKinds[draft.kind].href,
      onceDate: once ? draft.onceDate : undefined,
      times: once ? [times[0]] : scheduleType === "fixed_times" ? [...times].sort() : undefined,
      prayers: prayer ? prayers : undefined, prayerOffsetMinutes: prayer ? draft.prayerOffsetMinutes : undefined,
      intervalMinutes: interval ? draft.intervalMinutes : undefined,
      activeStart: interval ? draft.activeStart : undefined, activeEnd: interval ? draft.activeEnd : undefined,
    };
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (error || saving) return;
    setSaving(true);
    try {
      await upsertItem("reminders", currentRecord());
      close();
      notify(editing ? "حُفظت التغييرات." : "أُضيف التذكير.");
    } catch {
      notify("تعذّر حفظ التذكير.", "error");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5 px-4 pt-4 text-sm [&_input]:min-w-0 [&_input]:text-base">
      <div className="flex items-end gap-3">
        <ReminderIcon kind={draft.kind} />
        <Field label="نوع التذكير" className="min-w-0 flex-1">
          <Select value={draft.kind} onChange={e => patch({ kind: e.target.value as ReminderKind })}>
            {kinds.map(k => <option key={k} value={k}>{reminderKinds[k].label}</option>)}
          </Select>
        </Field>
      </div>
      <div className="space-y-3">
        <Field label="اسم التذكير">
          <Input required maxLength={90} value={draft.title} onChange={e => patch({ title: e.target.value })} placeholder="مثل شرب كوب ماء" />
        </Field>
        <Field label="رسالة الإشعار (اختيارية)">
          <Input maxLength={220} value={draft.message} onChange={e => patch({ message: e.target.value })} placeholder="حان موعد تذكيرك." />
        </Field>
      </div>
      <fieldset className="space-y-3">
        <legend className="mb-2 font-bold">متى أذكّركِ؟</legend>
        <div className="grid grid-cols-2 gap-1.5">
          {([["once", "مرة واحدة"], ["fixed_times", "أوقات متكررة"], ["interval", "كل فترة"], ["prayer", "مع الأذان"]] as const).map(([key, label]) =>
            <button className={optionStyle} type="button" key={key} aria-pressed={scheduleType === key} onClick={() => patch({ scheduleType: key })}>{label}</button>
          )}
        </div>
        {once ? (
          <div className="grid grid-cols-2 gap-2">
            <Field label="التاريخ" className="min-w-0">
              <Input type="date" required min={today} dir="ltr" value={draft.onceDate} onChange={e => patch({ onceDate: e.target.value })}/>
            </Field>
            <Field label="الوقت" className="min-w-0">
              <Input type="time" required dir="ltr" value={times[0]} onChange={e => patch({ times: [e.target.value] })}/>
            </Field>
          </div>
        ) : interval ? (
          <div className="space-y-3">
            <Field label="الفاصل بالدقائق">
              <Select value={draft.intervalMinutes} onChange={e => patch({ intervalMinutes: Number(e.target.value) })}>
                {[...new Set([15, 30, 45, 60, 90, 120, 180, draft.intervalMinutes!])].map(m => <option key={m} value={m}>{m} دقيقة</option>)}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="من" className="min-w-0"><Input required type="time" dir="ltr" value={draft.activeStart} onChange={e => patch({ activeStart: e.target.value })} /></Field>
              <Field label="حتى" className="min-w-0"><Input required type="time" dir="ltr" value={draft.activeEnd} onChange={e => patch({ activeEnd: e.target.value })} /></Field>
            </div>
          </div>
        ) : prayer ? (
          <div className="space-y-3">
            <Select aria-label="التوقيت بالنسبة للأذان" value={draft.prayerOffsetMinutes} onChange={e => patch({ prayerOffsetMinutes: Number(e.target.value) })}>
              {[...new Set([-15, -10, -5, 0, 5, 10, 15, draft.prayerOffsetMinutes!])].map(m =>
                <option key={m} value={m}>{m === 0 ? "وقت الأذان" : `${m < 0 ? "قبل" : "بعد"} الأذان بـ ${Math.abs(m)} د`}</option>
              )}
            </Select>
            <div className="grid grid-cols-5 gap-1">
              {prayerKeys.map(key => <button type="button" className={optionStyle} key={key} aria-pressed={prayers.includes(key)} onClick={() => patch({ prayers: toggle(prayers, key) })}>{PRAYER_LABELS_AR[key]}</button>)}
            </div>
          </div>
        ) : (
          <div className="grid min-[400px]:grid-cols-2 gap-2">
            {times.map((time, i) => (
              <div className="field-frame flex items-center rounded-2xl bg-surface border border-line" key={i}>
                <Input type="time" required dir="ltr" aria-label={`وقت التذكير ${i + 1}`} value={time} className="flex-1 border-0 bg-transparent px-1 text-center"
                  onChange={e => patch({ times: times.map((t, j) => i === j ? e.target.value : t) })} />
                {times.length > 1 && <button type="button" aria-label={`إزالة ${time}`} className="w-8 h-11 shrink-0 grid place-items-center text-muted" onClick={() => patch({ times: times.filter((_, j) => i !== j) })}><X size={15} /></button>}
              </div>
            ))}
            <Button variant="outline" className="text-primary text-xs border-dashed" onClick={() => patch({ times: [...times, ""] })}><Plus size={15} />إضافة وقت</Button>
          </div>
        )}
      </fieldset>
      {!once && <fieldset>
        <div className="spread mb-1">
          <span className="font-bold">أيام التكرار</span>
          <button type="button" className="min-h-10 text-xs font-bold text-primary" onClick={() => patch({ daysOfWeek: daysOfWeek.length === 7 ? [] : [0,1,2,3,4,5,6] })}>
            {daysOfWeek.length === 7 ? "إلغاء التحديد" : "كل يوم"}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {[6,0,1,2,3,4,5].map(d => <button key={d} type="button" className={optionStyle} aria-pressed={daysOfWeek.includes(d)} onClick={() => patch({ daysOfWeek: toggle(daysOfWeek, d) })}>{weekdays[d]}</button>)}
        </div>
      </fieldset>}
      <div className="space-y-2">
        <div className="spread">
          <span className="flex items-center gap-2 font-bold">
            {soundEnabled ? <Volume2 className="text-primary" size={18}/> : <VolumeX size={18}/>}
            {soundEnabled ? "جرس هادئ" : "صامت"}
          </span>
          <Switch label="صوت التذكير" on={soundEnabled} change={() => {
            if (!soundEnabled) playGentleChime();
            patch({ soundEnabled: !soundEnabled });
          }}/>
        </div>
        <TestAlert reminder={currentRecord()}/>
      </div>
      <div className="sticky bottom-0 space-y-2 bg-bg py-3 border-t border-line">
        {error ? <p role="alert" className="text-xs text-danger">{error}</p>
          : !next && <p className="text-xs text-muted">لا يوجد موعد متاح. راجعي ساعات الهدوء أو إعدادات الصلاة.</p>}
        <div className="flex gap-2">
          <Button className="flex-1" type="submit" disabled={!!error || saving}>{editing ? "حفظ التغييرات" : "حفظ وتفعيل التذكير"}</Button>
          {editing && <Button variant="outline" className="text-danger" aria-label="حذف التذكير" onClick={() => { close(); void removeItem("reminders", initial.id, true); }}><Trash2 size={18}/></Button>}
        </div>
      </div>
    </form>
  );
}
