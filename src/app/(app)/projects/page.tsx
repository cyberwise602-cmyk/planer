"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, BottomSheet, Button, Card, EmptyState, Field, Input, PageHeader, ProgressBar, Select, Tabs, Textarea } from "@/components/ui/Primitives";
import { uid } from "@/lib/utils";
import type { Project } from "@/types/models";

const TEMPLATES = [
  { key: "business", name: "بدء مشروع تجاري", steps: ["بحث السوق", "تحديد العرض والتكلفة", "خطة الإطلاق"] },
  { key: "digital", name: "إطلاق منتج رقمي", steps: ["تصميم النموذج الأولي", "التطوير والاختبار", "الإطلاق"] },
  { key: "skill", name: "تعلم مهارة جديدة", steps: ["اختيار المصادر", "تطبيق أسبوعي", "مشروع تطبيقي"] },
  { key: "exam", name: "الاستعداد لامتحان", steps: ["حصر المواد", "جدول المراجعة", "حل اختبارات سابقة"] },
  { key: "travel", name: "تخطيط رحلة", steps: ["الميزانية", "الحجوزات", "قائمة الأمتعة"] },
];

export default function ProjectsPage() {
  const { profile, data, upsertItem, notify } = useApp();
  const [view, setView] = useState("cards");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [budget, setBudget] = useState("");
  const [goalId, setGoalId] = useState("");

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("projects", {
      id: uid(),
      userId: profile.id,
      goalId: goalId || undefined,
      name: name.trim(),
      description: description.trim(),
      color: "#6F8B74",
      status: "planning",
      priority: "medium",
      deadline: deadline || undefined,
      budget: budget ? Number(budget) : undefined,
      currency: profile.preferredCurrency,
      notes: "",
      milestones: [],
      createdAt: now,
      updatedAt: now,
    });
    setSheetOpen(false);
    setName("");
    setDescription("");
    notify("تم إنشاء المشروع.");
  }

  async function applyTemplate(tpl: (typeof TEMPLATES)[number]) {
    const now = new Date().toISOString();
    await upsertItem("projects", {
      id: uid(),
      userId: profile.id,
      name: tpl.name,
      description: "مشروع مُنشأ من قالب جاهز قابل للتعديل.",
      color: "#3E708A",
      status: "planning",
      priority: "medium",
      currency: profile.preferredCurrency,
      notes: "",
      milestones: tpl.steps.map((title) => ({ id: uid(), title, done: false })),
      templateKey: tpl.key,
      createdAt: now,
      updatedAt: now,
    });
    notify(`تم إنشاء مشروع «${tpl.name}».`);
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="المشاريع"
        subtitle="قسّمي كل مشروع إلى مراحل وتابعي خطواته."
        action={<Button size="sm" onClick={() => setSheetOpen(true)}><Plus className="h-4 w-4" />مشروع جديد</Button>}
      />

      <Tabs items={[{ key: "cards", label: "بطاقات" }, { key: "kanban", label: "كانبان" }, { key: "templates", label: "قوالب" }]} active={view} onChange={setView} />

      {view === "templates" ? (
        <div className="grid gap-3">
          {TEMPLATES.map((tpl) => (
            <Card key={tpl.key} className="space-y-2.5">
              <h3 className="font-bold text-sm">{tpl.name}</h3>
              <ul className="list-disc list-inside text-xs text-muted">{tpl.steps.map((s) => <li key={s}>{s}</li>)}</ul>
              <Button size="sm" variant="secondary" onClick={() => applyTemplate(tpl)}>استخدام القالب</Button>
            </Card>
          ))}
        </div>
      ) : data.projects.length === 0 ? (
        <EmptyState title="لا توجد مشاريع بعد" description="أنشئ مشروعك الأول أو استخدم أحد القوالب الجاهزة." action={<Button size="sm" onClick={() => setSheetOpen(true)}>إنشاء مشروع</Button>} />
      ) : view === "kanban" ? (
        <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
          {(["planning", "active", "completed"] as Project["status"][]).map((st) => (
            <div key={st} className="min-w-[250px] w-[250px] shrink-0 snap-start rounded-3xl border border-line bg-surface-alt/60 p-3 space-y-2">
              <h3 className="text-xs font-bold">{st === "planning" ? "تخطيط" : st === "active" ? "قيد التنفيذ" : "مكتمل"}</h3>
              {data.projects.filter((p) => p.status === st).map((p) => (
                <Link key={p.id} href={`/projects/${p.id}`} className="block planner-card p-3 text-sm font-medium">{p.name}</Link>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-3">
          {data.projects.map((p) => {
            const done = p.milestones.filter((m) => m.done).length;
            const pct = p.milestones.length > 0 ? Math.round((done / p.milestones.length) * 100) : 0;
            return (
              <Link key={p.id} href={`/projects/${p.id}`} className="block">
                <Card className="space-y-2.5 hover:border-primary transition-colors">
                  <div className="flex justify-between gap-2">
                    <h2 className="font-bold text-base">{p.name}</h2>
                    <Badge>{p.status}</Badge>
                  </div>
                  {p.description ? <p className="text-xs text-muted line-clamp-2">{p.description}</p> : null}
                  <ProgressBar value={pct} />
                  <p className="text-[11px] text-muted">{done}/{p.milestones.length} معالم</p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="مشروع جديد">
        <form onSubmit={createProject} className="space-y-3">
          <Field label="اسم المشروع"><Input required value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="الوصف"><Textarea value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[70px]" /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="الموعد النهائي"><Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></Field>
            <Field label={`الميزانية (${profile.preferredCurrency})`}><Input type="number" min="0" value={budget} onChange={(e) => setBudget(e.target.value)} /></Field>
          </div>
          <Field label="ربط بهدف">
            <Select value={goalId} onChange={(e) => setGoalId(e.target.value)}>
              <option value="">بدون ربط</option>
              {data.goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </Select>
          </Field>
          <Button type="submit" className="w-full">إنشاء المشروع</Button>
        </form>
      </BottomSheet>
    </div>
  );
}
