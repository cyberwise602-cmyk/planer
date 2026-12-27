"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Check, Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, EmptyState, Field, Input, PageHeader, ProgressBar, Select, Textarea } from "@/components/ui/Primitives";
import { uid } from "@/lib/utils";
import type { Project } from "@/types/models";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data, upsertItem, removeItem } = useApp();
  const [msInput, setMsInput] = useState("");

  const project = data.projects.find((p) => p.id === params.id);
  if (!project) return <EmptyState title="المشروع غير موجود" action={<Button onClick={() => router.push("/projects")}>العودة</Button>} />;

  const done = project.milestones.filter((m) => m.done).length;
  const pct = project.milestones.length > 0 ? Math.round((done / project.milestones.length) * 100) : 0;

  async function save(patch: Partial<Project>) {
    await upsertItem("projects", { ...project!, ...patch, updatedAt: new Date().toISOString() });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={project.name}
        subtitle={project.description}
        backHref="/projects"
        action={
          <Button size="sm" variant="danger" onClick={async () => { await removeItem("projects", project.id, true); router.push("/projects"); }}>
            <Trash2 className="h-4 w-4" />حذف
          </Button>
        }
      />

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-lg font-bold text-primary">{pct}%</span>
          <Select value={project.status} onChange={(e) => save({ status: e.target.value as Project["status"] })} className="w-auto min-h-[40px]">
            <option value="planning">تخطيط</option>
            <option value="active">نشط</option>
            <option value="paused">متوقف</option>
            <option value="completed">مكتمل</option>
            <option value="archived">مؤرشف</option>
          </Select>
        </div>
        <ProgressBar value={pct} />
      </Card>

      <Card className="space-y-3">
        <h2 className="text-sm font-bold">معالم المشروع</h2>
        <div className="flex gap-2">
          <Input value={msInput} onChange={(e) => setMsInput(e.target.value)} placeholder="إضافة خطوة..." />
          <Button onClick={() => { if (!msInput.trim()) return; save({ milestones: [...project.milestones, { id: uid(), title: msInput.trim(), done: false }] }); setMsInput(""); }}><Plus className="h-4 w-4" /></Button>
        </div>
        {project.milestones.map((m) => (
          <div key={m.id} className="flex items-center gap-2 rounded-xl bg-bg px-3 py-2 text-sm">
            <button type="button" onClick={() => save({ milestones: project.milestones.map((x) => x.id === m.id ? { ...x, done: !x.done } : x) })} className={`h-5 w-5 rounded-full border flex items-center justify-center cursor-pointer ${m.done ? "bg-primary border-primary text-primary-text" : "border-line"}`}>
              {m.done ? <Check className="h-3 w-3" /> : null}
            </button>
            <span className={`flex-1 ${m.done ? "line-through text-muted" : ""}`}>{m.title}</span>
          </div>
        ))}
      </Card>

      <Card>
        <Field label="ملاحظات المشروع">
          <Textarea value={project.notes} onChange={(e) => save({ notes: e.target.value })} className="min-h-[120px]" />
        </Field>
      </Card>
    </div>
  );
}
