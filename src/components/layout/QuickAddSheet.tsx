"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Mic, MicOff, Check,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Sticker, type StickerName } from "@/components/ui/DiaryArt";
import { BottomSheet, Button, Field, Input, Select, Textarea } from "@/components/ui/Primitives";
import { LIFE_AREAS, MOOD_OPTIONS } from "@/lib/constants";
import { toISODate } from "@/lib/domain/dates";
import { uid } from "@/lib/utils";
import type { CurrencyCode, LifeAreaKey } from "@/types/models";

type QuickKind =
  | "task"
  | "goal"
  | "habit"
  | "journal"
  | "expense"
  | "income"
  | "idea"
  | "event"
  | "mood"
  | "achievement"
  | "memory"
  | "prayer";

export function QuickAddSheet() {
  const {
    data,
    quickAddOpen,
    setQuickAddOpen,
    quickAddInitialType,
    dict,
    profile,
    upsertItem,
    notify,
  } = useApp();

  const [mode, setMode] = useState<QuickKind | null>(null);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(toISODate());
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>(profile.preferredCurrency || "DZD");
  const [category, setCategory] = useState("personal_development");
  const [moodKey, setMoodKey] = useState("calm");
  const [prayerKey, setPrayerKey] = useState<"fajr" | "dhuhr" | "asr" | "maghrib" | "isha">("fajr");
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const w = window as unknown as Record<string, unknown>;
      setVoiceSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    }
  }, []);

  useEffect(() => {
    if (quickAddOpen) {
      setMode((quickAddInitialType as QuickKind) || null);
      setDate(toISODate(new Date(),profile.timezone));
      setCurrency(profile.preferredCurrency || "DZD");
      setTitle("");
      setNotes("");
      setAmount("");
    } else if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
    }
  }, [quickAddOpen, quickAddInitialType, profile.preferredCurrency, profile.timezone]);

  const existingMood = data.moodEntries.find(m => m.entryDate === date);
  useEffect(() => {
    if (quickAddOpen && mode === "mood") {
      setMoodKey(existingMood?.moodKey ?? "calm");
      setNotes(existingMood?.note ?? "");
    }
  }, [quickAddOpen, mode, existingMood, date]);

  function toggleVoiceCapture() {
    if (typeof window === "undefined") return;
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    const w = window as unknown as Record<string, unknown>;
    const SpeechRecCtor = (w.SpeechRecognition || w.webkitSpeechRecognition) as
      | (new () => {
          lang: string;
          interimResults: boolean;
          continuous: boolean;
          onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
          onerror: (() => void) | null;
          onend: (() => void) | null;
          start: () => void;
          stop: () => void;
        })
      | undefined;
    if (!SpeechRecCtor) {
      notify("الإملاء الصوتي غير مدعوم في هذا المتصفح.", "warning");
      return;
    }

    const rec = new SpeechRecCtor();
    const langMap: Record<string, string> = { ar: "ar-DZ", fr: "fr-FR", en: "en-US" };
    rec.lang = langMap[profile.preferredLanguage] || "ar-SA";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setTitle((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setListening(false);
      notify("تعذّر التقاط الصوت، تأكد من إذن الميكروفون.", "warning");
    };
    rec.onend = () => {
      setListening(false);
    };
    recognitionRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }

  const options: { key: QuickKind; label: string; art: StickerName }[] = [
    { key: "task", label: dict.quickAdd.task, art: "planner" },
    { key: "goal", label: dict.quickAdd.goal, art: "target" },
    { key: "habit", label: dict.quickAdd.habit, art: "tulips" },
    { key: "journal", label: dict.quickAdd.journal, art: "letter" },
    { key: "expense", label: dict.quickAdd.expense, art: "purse" },
    { key: "income", label: dict.quickAdd.income, art: "coins" },
    { key: "idea", label: dict.quickAdd.idea, art: "excited" },
    { key: "event", label: dict.quickAdd.event, art: "calendar" },
    { key: "mood", label: dict.quickAdd.mood, art: "happy" },
    { key: "achievement", label: dict.quickAdd.achievement, art: "trophy" },
    { key: "memory", label: dict.quickAdd.memory, art: "camera" },
    { key: "prayer", label: dict.quickAdd.prayer, art: "lantern" },
  ];

  const selected = options.find(option => option.key === mode);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date().toISOString();
    const cleanTitle = title.trim();

    if (mode === "mood") {
      const mood = MOOD_OPTIONS.find((m) => m.key === moodKey) || MOOD_OPTIONS[1];
      await upsertItem("moodEntries", {
        ...existingMood,
        id: existingMood?.id ?? `mood-${date}`,
        userId: profile.id,
        entryDate: date,
        moodKey: mood.key,
        moodLabel: mood.ar,
        color: mood.color,
        note: notes.trim(),
        createdAt: existingMood?.createdAt ?? now,
        updatedAt: now,
      });
      notify("تم تسجيل مزاج اليوم في حديقة المزاج.");
      setQuickAddOpen(false);
      return;
    }

    if (mode === "prayer") {
      await upsertItem("prayerEntries", {
        id: `prayer-${date}-${prayerKey}`,
        userId: profile.id,
        entryDate: date,
        prayerKey,
        status: "completed",
        note: notes.trim(),
        createdAt: now,
        updatedAt: now,
      });
      notify("تم تسجيل الصلاة بهدوء.");
      setQuickAddOpen(false);
      return;
    }

    if (mode === "expense" || mode === "income") {
      const num = Number(amount);
      if (!Number.isFinite(num) || num <= 0) {
        notify("أدخل مبلغًا صحيحًا أكبر من صفر.", "warning");
        return;
      }
      await upsertItem("transactions", {
        id: uid(),
        userId: profile.id,
        kind: mode,
        amount: num,
        currency,
        category: cleanTitle || (mode === "expense" ? "عام" : "دخل"),
        description: cleanTitle || notes.trim() || (mode === "expense" ? "مصروف" : "دخل"),
        txDate: date,
        paymentMethod: "cash",
        isRecurring: false,
        notes: notes.trim(),
        createdAt: now,
        updatedAt: now,
      });
      notify(mode === "expense" ? "تم تسجيل المصروف." : "تم تسجيل الدخل.");
      setQuickAddOpen(false);
      return;
    }

    if (!cleanTitle) {
      notify("يرجى كتابة عنوان مختصر أولاً.", "warning");
      return;
    }

    if (mode === "task") {
      await upsertItem("tasks", {
        id: uid(),
        userId: profile.id,
        title: cleanTitle,
        description: notes.trim(),
        dueDate: date,
        priority: "medium",
        status: "todo",
        isTopThree: false,
        category,
        tags: [],
        subtasks: [],
        notes: "",
        createdAt: now,
        updatedAt: now,
      });
      notify("تمت إضافة المهمة.");
    } else if (mode === "goal") {
      await upsertItem("goals", {
        id: uid(),
        userId: profile.id,
        year: profile.activeYear,
        category: category as LifeAreaKey,
        title: cleanTitle,
        description: notes.trim(),
        motivation: "",
        whyItMatters: "",
        firstStep: "",
        deadline: `${profile.activeYear}-12-31`,
        priority: "medium",
        status: "active",
        measurementType: "percentage",
        currentValue: 0,
        targetValue: 100,
        autoProgress: true,
        expectedObstacles: "",
        requiredResources: "",
        successCriteria: "",
        personalReward: "",
        reflectionNotes: "",
        milestones: [],
        createdAt: now,
        updatedAt: now,
      });
      notify("تمت إضافة الهدف بنجاح.");
    } else if (mode === "habit") {
      await upsertItem("habits", {
        id: uid(),
        userId: profile.id,
        title: cleanTitle,
        description: notes.trim(),
        category,
        habitKind: "positive",
        frequency: "daily",
        targetDays: [0, 1, 2, 3, 4, 5, 6],
        targetCount: 1,
        difficulty: "easy",
        restDays: [],
        color: "#6F8B74",
        icon: "check",
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      });
      notify("تمت إضافة العادة الجديدة.");
    } else if (mode === "journal") {
      await upsertItem("journalEntries", {
        id: uid(),
        userId: profile.id,
        entryDate: date,
        templateType: "free",
        title: cleanTitle,
        content: notes.trim(),
        isPrivate: true,
        tags: [],
        createdAt: now,
        updatedAt: now,
      });
      notify("تم حفظ التدوينة بخصوصية.");
    } else if (mode === "idea") {
      await upsertItem("notes", {
        id: uid(),
        userId: profile.id,
        title: cleanTitle,
        content: notes.trim(),
        folder: "ideas",
        templateType: "ideas",
        tags: ["فكرة"],
        links: [],
        isFavorite: false,
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      });
      notify("تم حفظ الفكرة في صندوق الأفكار.");
    } else if (mode === "event") {
      await upsertItem("calendarEvents", {
        id: uid(),
        userId: profile.id,
        title: cleanTitle,
        description: notes.trim(),
        category: "personal",
        color: "#6F8B74",
        startAt: `${date}T10:00:00`,
        endAt: `${date}T11:00:00`,
        allDay: false,
        timezone: profile.timezone,
        isBirthday: false,
        notes: "",
        createdAt: now,
        updatedAt: now,
      });
      notify("تمت إضافة الموعد إلى التقويم.");
    } else if (mode === "achievement") {
      await upsertItem("achievements", {
        id: uid(),
        userId: profile.id,
        title: cleanTitle,
        achievedOn: date,
        category: "personal",
        reflection: notes.trim(),
        noteColor: "#F5E7C8",
        createdAt: now,
        updatedAt: now,
      });
      notify("أُضيفت ورقة جديدة إلى جرة الإنجازات.");
    } else if (mode === "memory") {
      await upsertItem("memories", {
        id: uid(),
        userId: profile.id,
        title: cleanTitle,
        memoryDate: date,
        description: notes.trim(),
        location: "",
        mood: moodKey,
        tags: [],
        photos: [],
        stickers: [],
        background: "#F8F7F2",
        isFavorite: false,
        createdAt: now,
        updatedAt: now,
      });
      notify("تم حفظ الذكرى.");
    }

    setQuickAddOpen(false);
  }

  return (
    <BottomSheet
      open={quickAddOpen}
      onClose={() => setQuickAddOpen(false)}
      title={selected?.label ?? dict.quickAdd.title}
      sticker={selected?.art ?? "bow"}
      onBack={mode ? () => setMode(null) : undefined}
    >
      {!mode ? (
        <div className="quick-index">
          {options.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setMode(opt.key)}
            >
              <Sticker name={opt.art} />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          {mode === "mood" ? (
            <div className="grid grid-cols-3 gap-2">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  aria-pressed={moodKey === m.key}
                  onClick={() => setMoodKey(m.key)}
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl border p-2 text-xs font-medium cursor-pointer ${
                    moodKey === m.key ? "border-primary bg-primary/10 text-ink" : "border-line bg-bg text-muted"
                  }`}
                >
                  <Sticker name={m.key} className="size-14"/>
                  <span>{m.ar}</span>
                </button>
              ))}
            </div>
          ) : mode === "prayer" ? (
            <Field label="الصلاة">
              <Select value={prayerKey} onChange={(e) => setPrayerKey(e.target.value as typeof prayerKey)}>
                <option value="fajr">الفجر</option>
                <option value="dhuhr">الظهر</option>
                <option value="asr">العصر</option>
                <option value="maghrib">المغرب</option>
                <option value="isha">العشاء</option>
              </Select>
            </Field>
          ) : (
            <Field label={mode === "expense" || mode === "income" ? "الوصف / الفئة" : "العنوان"}>
              <div className="flex items-center gap-2">
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    mode === "expense"
                      ? "مثال: مقاضي، نقل، قهوة"
                      : mode === "income"
                        ? "مثال: راتب، عمل حر"
                        : "اكتب عنوانًا واضحًا..."
                  }
                  autoFocus
                  className="flex-1"
                />
                {voiceSupported ? (
                  <button
                    type="button"
                    onClick={toggleVoiceCapture}
                    aria-label={listening ? "إيقاف التسجيل الصوتي" : "إملاء صوتي"}
                    aria-pressed={listening}
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                      listening
                        ? "border-danger bg-danger/15 text-danger animate-pulse"
                        : "border-line bg-surface text-muted hover:text-ink"
                    }`}
                  >
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                ) : null}
              </div>
              {listening ? (
                <p className="mt-1 text-[11px] text-danger">جارٍ الاستماع… تكلّم الآن</p>
              ) : null}
            </Field>
          )}

          {(mode === "expense" || mode === "income") && (
            <Field label="المبلغ (دج)">
              <Input
                type="number"
                step="1"
                min="0"
                inputMode="numeric"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="مثال: 1500"
              />
            </Field>
          )}

          {(mode === "task" || mode === "goal" || mode === "habit") && (
            <Field label="مجال الحياة">
              <Select value={category} onChange={(e) => setCategory(e.target.value)}>
                {LIFE_AREAS.map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.ar}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <Field label="التاريخ">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>

          <Field label="ملاحظة / تفاصيل (اختياري)">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أضف تفاصيل أو تأملًا قصيرًا..."
              className="min-h-[80px]"
            />
          </Field>

          <div className="flex gap-2 pt-2">
            <Button type="submit" className="flex-1">
              <Check size={18} aria-hidden /> {dict.common.save}
            </Button>
            <Button type="button" variant="outline" onClick={() => setQuickAddOpen(false)}>
              {dict.common.cancel}
            </Button>
          </div>
        </form>
      )}
    </BottomSheet>
  );
}
