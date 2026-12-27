"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Check, Shield, Wand2, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Card, Field, PageHeader, Textarea } from "@/components/ui/Primitives";
import type { AIProposalPayload } from "@/lib/domain/ai";
import { uid } from "@/lib/utils";
import { toISODate } from "@/lib/domain/dates";

export default function AIAssistantPage() {
  const { profile, preferences, data, updatePreferences, upsertItem, notify } = useApp();
  const [providerStatus, setProviderStatus] = useState<{ configured: boolean; provider: string | null; model: string | null } | null>(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<AIProposalPayload | null>(null);

  useEffect(() => {
    fetch("/api/ai/status")
      .then((r) => r.json())
      .then(setProviderStatus)
      .catch(() => setProviderStatus({ configured: false, provider: null, model: null }));
  }, []);

  async function requestPlan(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setProposal(null);
    if (!prompt.trim()) return;
    if (!preferences.aiConsent.core) {
      setError("يرجى تفعيل إذن استخدام سياق التخطيط الأساسي أولاً.");
      return;
    }
    setLoading(true);
    try {
      const ctx: Record<string, unknown> = {
        activeYear: profile.activeYear,
        goals: data.goals.slice(0, 20).map((g) => ({ id: g.id, title: g.title, deadline: g.deadline, status: g.status })),
        tasks: data.tasks.filter((t) => !t.deletedAt).slice(0, 30).map((t) => ({ id: t.id, title: t.title, dueDate: t.dueDate, status: t.status })),
        habits: data.habits.slice(0, 15).map((h) => ({ title: h.title, frequency: h.frequency })),
      };
      if (preferences.aiConsent.journal) ctx.journalEntries = data.journalEntries.slice(0, 10).map((j) => ({ date: j.entryDate, title: j.title, content: j.content }));
      if (preferences.aiConsent.finance) ctx.finance = data.transactions.slice(0, 20).map((t) => ({ kind: t.kind, amount: t.amount, currency: t.currency, category: t.category }));
      if (preferences.aiConsent.health) ctx.health = { sleepCount: data.sleepEntries.length, exerciseCount: data.exerciseEntries.length };
      if (preferences.aiConsent.spiritual) ctx.spiritual = { duaCount: data.duaEntries.length, activeQuranPlans: data.quranPlans.length };

      const res = await fetch("/api/ai/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          locale: profile.preferredLanguage,
          consents: preferences.aiConsent,
          context: ctx,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message || "تعذر الاتصال بمزود الذكاء الاصطناعي.");
      } else {
        setProposal(json.proposal);
      }
    } catch {
      setError("أنت غير متصل أو تعذر الوصول للخادم.");
    } finally {
      setLoading(false);
    }
  }

  async function applyProposal() {
    if (!proposal) return;
    const now = new Date().toISOString();
    const today = toISODate();
    for (const act of proposal.actions) {
      if (act.type === "create_task") {
        await upsertItem("tasks", {
          id: uid(),
          userId: profile.id,
          title: act.title,
          description: "أُنشئت بعد موافقتك على اقتراح المساعد",
          dueDate: act.dueDate || today,
          priority: act.priority,
          status: "todo",
          isTopThree: false,
          estimatedMinutes: act.estimatedMinutes,
          category: act.category,
          tags: ["ai"],
          subtasks: [],
          notes: "",
          createdAt: now,
          updatedAt: now,
        });
      } else if (act.type === "create_goal") {
        await upsertItem("goals", {
          id: uid(),
          userId: profile.id,
          year: profile.activeYear,
          category: act.category,
          title: act.title,
          description: "",
          motivation: "",
          whyItMatters: "",
          firstStep: act.firstStep,
          deadline: act.deadline,
          priority: "medium",
          status: "active",
          measurementType: "number",
          currentValue: 0,
          targetValue: act.targetValue,
          unit: act.unit,
          autoProgress: false,
          expectedObstacles: "",
          requiredResources: "",
          successCriteria: "",
          personalReward: "",
          reflectionNotes: "",
          milestones: [],
          createdAt: now,
          updatedAt: now,
        });
      } else if (act.type === "create_habit") {
        await upsertItem("habits", {
          id: uid(),
          userId: profile.id,
          title: act.title,
          description: "",
          category: act.category,
          habitKind: "positive",
          frequency: act.frequency,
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
      } else if (act.type === "reschedule_task") {
        const existing = data.tasks.find((t) => t.id === act.taskId);
        if (existing) await upsertItem("tasks", { ...existing, dueDate: act.newDueDate });
      }
    }
    setProposal(null);
    setPrompt("");
    notify("تم حفظ التغييرات التي وافقت عليها.");
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="المساعد الذكي للتخطيط"
        subtitle="راجعي الخطّة قبل الموافقة على أي تعديل."
      />

      {/* Real Provider Status */}
      <Card className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          <Wand2 className="h-4 w-4 text-primary" />
          <span>حالة المزود:</span>
          {providerStatus?.configured ? (
            <Badge tone="success">{providerStatus.provider} ({providerStatus.model})</Badge>
          ) : (
            <Badge tone="warning">غير مُعدَّد في البيئة</Badge>
          )}
        </div>
        {!providerStatus?.configured ? (
          <p className="w-full text-xs text-muted leading-relaxed">
            لتفعيل الاقتراحات الحقيقية، أضف <code>AI_PROVIDER</code> و<code>AI_API_KEY</code> في متغيرات البيئة على الخادم.
            لا يُرسل التطبيق أي بيانات ولن يعرض استجابات مزيفة.
          </p>
        ) : null}
      </Card>

      {/* Explicit Granular Consents */}
      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-ink flex items-center gap-2"><Shield className="h-4 w-4 text-primary" />أذونات البيانات الصريحة</h2>
        <div className="grid grid-cols-1 gap-2 text-xs">
          {(
            [
              ["core", "الأساسية: الأهداف والمهام والعادات"],
              ["journal", "اليوميات (حساسة — اختيارية)"],
              ["finance", "المالية (حساسة — اختيارية)"],
              ["health", "الصحة والنوم والرياضة (حساسة)"],
              ["spiritual", "الروحانيات (حساسة — اختيارية)"],
              ["cycle", "الدورة الشهرية (معزولة — اختيارية)"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 rounded-xl bg-bg p-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.aiConsent[key]}
                onChange={(e) =>
                  updatePreferences({
                    aiConsent: { ...preferences.aiConsent, [key]: e.target.checked },
                  })
                }
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </Card>

      <Card>
        <form onSubmit={requestPlan} className="space-y-3">
          <Field label="بماذا يمكن للمساعد أن يساعدك في التخطيط؟">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="مثال: ساعدني في تقسيم هدف قراءة 12 كتابًا إلى مهام أسبوعية واقعية..."
              className="min-h-[100px]"
            />
          </Field>
          {error ? (
            <div className="flex items-start gap-2 rounded-2xl bg-warning/10 border border-warning/30 p-3 text-xs text-ink">
              <AlertCircle className="h-4 w-4 shrink-0 text-warning mt-0.5" />
              <span>{error}</span>
            </div>
          ) : null}
          <Button type="submit" disabled={loading || !providerStatus?.configured}>
            {loading ? "جاري التحليل..." : "اقتراح خطة للمراجعة"}
          </Button>
        </form>
      </Card>

      {proposal ? (
        <Card className="space-y-3 border-primary">
          <h2 className="text-sm font-bold text-primary">اقتراح بانتظار موافقتك</h2>
          <p className="text-sm text-ink">{proposal.summary}</p>
          <div className="space-y-2">
            {proposal.actions.map((act, i) => (
              <div key={i} className="rounded-xl bg-surface-alt px-3 py-2 text-xs">
                <strong>{act.type}:</strong> {"title" in act ? act.title : act.newDueDate}
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Button onClick={applyProposal}><Check className="h-4 w-4" />موافقة وحفظ التغييرات</Button>
            <Button variant="outline" onClick={() => setProposal(null)}><X className="h-4 w-4" />رفض</Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
