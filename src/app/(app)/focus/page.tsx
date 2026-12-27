"use client";

import React, { useEffect, useRef, useState } from "react";
import { Maximize2, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input, PageHeader, Select, Tabs } from "@/components/ui/Primitives";
import { diaryImage } from "@/components/ui/DiaryArt";
import { uid } from "@/lib/utils";
import { toISODate } from "@/lib/domain/dates";

type TimerMode = "pomodoro" | "short_break" | "long_break" | "deep_work" | "custom";

const DURATIONS: Record<TimerMode, number> = {
  pomodoro: 25,
  short_break: 5,
  long_break: 15,
  deep_work: 50,
  custom: 30,
};

export default function FocusModePage() {
  const { profile, data, upsertItem, notify } = useApp();
  const [mode, setMode] = useState<TimerMode>("pomodoro");
  const [customMinutes, setCustomMinutes] = useState(30);
  const [running, setRunning] = useState(false);
  const [endTimestamp, setEndTimestamp] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState(DURATIONS.pomodoro * 60 * 1000);
  const [startedAtIso, setStartedAtIso] = useState<string | null>(null);
  const [linkedTaskId, setLinkedTaskId] = useState("");
  const [sessionNotes, setSessionNotes] = useState("");
  const [soundOn, setSoundOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const plannedMinutes = mode === "custom" ? Math.max(1, customMinutes) : DURATIONS[mode];

  // Timestamp-based countdown so minimizing/reopening stays accurate
  useEffect(() => {
    if (!running || !endTimestamp) return;
    const tick = () => {
      const left = Math.max(0, endTimestamp - Date.now());
      setRemainingMs(left);
      if (left === 0) {
        setRunning(false);
        setEndTimestamp(null);
        saveSession(plannedMinutes, true);
      }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, endTimestamp]);

  // Optional gentle synthetic brown noise via Web Audio API (no external unlicensed audio)
  useEffect(() => {
    if (soundOn && running) {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const bufferSize = 2 * ctx.sampleRate;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 0.12;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        noise.connect(ctx.destination);
        noise.start();
        audioCtxRef.current = ctx;
      } catch {
        // ignore audio errors
      }
    }
    return () => {
      audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
    };
  }, [soundOn, running]);

  async function saveSession(actualMin: number, completed: boolean) {
    const now = new Date().toISOString();
    await upsertItem("focusSessions", {
      id: uid(),
      userId: profile.id,
      taskId: linkedTaskId || undefined,
      mode,
      plannedMinutes,
      actualMinutes: actualMin,
      startedAt: startedAtIso || now,
      endedAt: now,
      completed,
      notes: sessionNotes.trim(),
      createdAt: now,
      updatedAt: now,
    });
    notify(completed ? "أحسنت! اكتملت جلسة التركيز وتم حفظها." : "تم حفظ تقدم الجلسة.");
  }

  function handleStartPause() {
    if (running) {
      setRunning(false);
      setEndTimestamp(null);
    } else {
      setStartedAtIso(new Date().toISOString());
      setEndTimestamp(Date.now() + remainingMs);
      setRunning(true);
    }
  }

  function handleReset(nextMode: TimerMode = mode) {
    setRunning(false);
    setEndTimestamp(null);
    setMode(nextMode);
    const mins = nextMode === "custom" ? Math.max(1, customMinutes) : DURATIONS[nextMode];
    setRemainingMs(mins * 60 * 1000);
  }

  const mm = String(Math.floor(remainingMs / 60000)).padStart(2, "0");
  const ss = String(Math.floor((remainingMs % 60000) / 1000)).padStart(2, "0");
  const todayIso = toISODate();
  const todayMinutes = data.focusSessions
    .filter((f) => f.startedAt.startsWith(todayIso))
    .reduce((s, f) => s + f.actualMinutes, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="وضع التركيز"
        subtitle={`ركّزتِ اليوم ${todayMinutes} دقيقة`}
        action={
          <div className="flex gap-1.5">
            <Button size="icon" variant="outline" aria-label="الصوت المحيط" onClick={() => setSoundOn((v) => !v)}>
              {soundOn ? <Volume2 className="h-4 w-4 text-primary" /> : <VolumeX className="h-4 w-4" />}
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label="ملء الشاشة"
              onClick={() => {
                if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
                else document.documentElement.requestFullscreen?.().catch(() => {});
              }}
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      <Tabs
        items={[
          { key: "pomodoro", label: "بومودورو (25)" },
          { key: "deep_work", label: "تركيز عميق (50)" },
          { key: "short_break", label: "استراحة قصيرة" },
          { key: "long_break", label: "استراحة طويلة" },
          { key: "custom", label: "مخصص" },
        ]}
        active={mode}
        onChange={(k) => handleReset(k as TimerMode)}
      />

      <Card className="p-6 sm:p-10 text-center space-y-6">
        {mode === "custom" && !running ? (
          <div className="mx-auto max-w-[160px]">
            <Field label="المدة (دقيقة)">
              <Input
                type="number"
                min="1"
                max="180"
                value={customMinutes}
                onChange={(e) => {
                  const v = Math.max(1, Number(e.target.value) || 25);
                  setCustomMinutes(v);
                  setRemainingMs(v * 60 * 1000);
                }}
              />
            </Field>
          </div>
        ) : null}

        <div className="timer-face">
          <img src={diaryImage("sand")} alt="" />
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="57" pathLength="100" strokeDasharray="100"
              strokeDashoffset={100 - 100 * remainingMs / (plannedMinutes * 60000)} />
          </svg>
          <span role="timer" dir="ltr">{mm}:{ss}</span>
        </div>

        <div className="flex justify-center gap-3">
          <Button size="lg" onClick={handleStartPause}>
            {running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            <span>{running ? "إيقاف مؤقت" : "بدء الجلسة"}</span>
          </Button>
          <Button size="lg" variant="outline" aria-label="إعادة المؤقت" onClick={() => handleReset(mode)}>
            <RotateCcw className="h-5 w-5" />
          </Button>
        </div>

        <div className="grid gap-3 text-start pt-2 border-t border-line">
          <Field label="مهمة مرتبطة">
            <Select value={linkedTaskId} onChange={(e) => setLinkedTaskId(e.target.value)}>
              <option value="">بدون مهمة محددة</option>
              {data.tasks.filter((t) => !t.deletedAt && t.status !== "completed").map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </Select>
          </Field>
          <Field label="ملاحظة الجلسة">
            <Input value={sessionNotes} onChange={(e) => setSessionNotes(e.target.value)} placeholder="ما الذي أنجزته؟" />
          </Field>
        </div>
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>إجمالي التركيز اليوم: <strong>{todayMinutes} دقيقة</strong></span>
        <span>عدد الجلسات المحفوظة: <strong>{data.focusSessions.length}</strong></span>
      </Card>
    </div>
  );
}
