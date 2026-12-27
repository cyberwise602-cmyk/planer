"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, EmptyState, Field, Input, PageHeader, ProgressBar, Tabs } from "@/components/ui/Primitives";
import { uid } from "@/lib/utils";

export default function LearningPage() {
  const { profile, data, upsertItem, removeItem, notify } = useApp();
  const [tab, setTab] = useState("courses");
  const [cName, setCName] = useState("");
  const [cProv, setCProv] = useState("");
  const [cLessons, setCLessons] = useState("10");

  const [sName, setSName] = useState("");
  const [sCat, setSCat] = useState("تقنية");

  return (
    <div className="space-y-4">
      <PageHeader title="التعلم والمهارات" subtitle="تابعي دوراتك وسجّلي المهارات التي تودّين تعلّمها." />
      <Tabs items={[{ key: "courses", label: "الدورات" }, { key: "skills", label: "المهارات" }]} active={tab} onChange={setTab} />

      {tab === "courses" ? (
        <div className="space-y-4">
          <Card>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!cName.trim()) return;
                const now = new Date().toISOString();
                await upsertItem("courses", {
                  id: uid(),
                  userId: profile.id,
                  name: cName.trim(),
                  provider: cProv.trim(),
                  totalLessons: Math.max(1, Number(cLessons) || 1),
                  completedLessons: 0,
                  status: "active",
                  notes: "",
                  createdAt: now,
                  updatedAt: now,
                });
                setCName("");
                setCProv("");
                notify("تمت إضافة الدورة.");
              }}
              className="grid gap-2"
            >
              <Input required value={cName} onChange={(e) => setCName(e.target.value)} placeholder="اسم الدورة..." className="sm:col-span-2" />
              <Input value={cProv} onChange={(e) => setCProv(e.target.value)} placeholder="المنصة..." />
              <div className="flex gap-2">
                <Input type="number" min="1" value={cLessons} onChange={(e) => setCLessons(e.target.value)} placeholder="الدروس" />
                <Button type="submit"><Plus className="h-4 w-4" /></Button>
              </div>
            </form>
          </Card>

          {data.courses.length === 0 ? (
            <EmptyState title="لا توجد دورات مسجلة بعد" />
          ) : (
            <div className="space-y-2.5">
              {data.courses.map((c) => {
                const pct = Math.round((c.completedLessons / Math.max(1, c.totalLessons)) * 100);
                return (
                  <Card key={c.id} className="space-y-2">
                    <div className="flex justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-sm">{c.name}</h3>
                        <p className="text-xs text-muted">{c.provider} • {c.completedLessons}/{c.totalLessons} دروس</p>
                      </div>
                      <button type="button" onClick={() => removeItem("courses", c.id, true)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                    </div>
                    <ProgressBar value={pct} />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const next = Math.min(c.totalLessons, c.completedLessons + 1);
                        upsertItem("courses", {
                          ...c,
                          completedLessons: next,
                          status: next >= c.totalLessons ? "completed" : "active",
                          completionDate: next >= c.totalLessons ? new Date().toISOString().slice(0, 10) : undefined,
                        });
                      }}
                    >
                      + إكمال درس
                    </Button>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <Card>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!sName.trim()) return;
                const now = new Date().toISOString();
                await upsertItem("skills", { id: uid(), userId: profile.id, name: sName.trim(), category: sCat, level: 2, milestones: [], resources: [], notes: "", createdAt: now, updatedAt: now });
                setSName("");
                notify("تمت إضافة المهارة.");
              }}
              className="flex flex-wrap gap-2"
            >
              <Input required value={sName} onChange={(e) => setSName(e.target.value)} placeholder="اسم المهارة..." className="flex-1 min-w-[160px]" />
              <Input value={sCat} onChange={(e) => setSCat(e.target.value)} placeholder="التصنيف" className="w-36" />
              <Button type="submit">إضافة</Button>
            </form>
          </Card>

          {data.skills.map((s) => (
            <Card key={s.id} className="space-y-2">
              <div className="flex justify-between">
                <h3 className="font-bold text-sm">{s.name} ({s.category})</h3>
                <button type="button" onClick={() => removeItem("skills", s.id, true)} className="text-muted hover:text-danger cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </div>
              <Field label={`المستوى الحالي (${s.level}/10)`}>
                <input type="range" min={1} max={10} value={s.level} onChange={(e) => upsertItem("skills", { ...s, level: Number(e.target.value) })} className="accent-primary" />
              </Field>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
