"use client";

import React from "react";
import Link from "next/link";
import { Sparkles, Wand2 } from "lucide-react";
import { Card, PageHeader } from "@/components/ui/Primitives";
import { diaryImage } from "@/components/ui/DiaryArt";

export default function AIAssistantPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="المساعد الذكي للتخطيط"
        subtitle="ميزة قيد التطوير لتسهيل تنظيم يومكِ وأهدافكِ."
      />

      <Card className="p-8 text-center space-y-4 border-primary/20">
        <div className="mx-auto flex flex-col items-center gap-3">
          <img src={diaryImage("bow")} alt="" width={60} height={60} />
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-alt text-primary">
            <Wand2 className="h-7 w-7" />
          </div>
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-alt px-3.5 py-1 text-xs font-bold text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            قريبًا
          </span>
          <h2 className="text-xl font-bold text-ink">المساعد الذكي قادم قريبًا</h2>
          <p className="text-sm leading-relaxed text-muted max-w-sm mx-auto">
            نعمل حاليًا على تجهيز مساعد تخطيط ذكي يساعدكِ على ترتيب مهامكِ وتقسيم أهدافكِ بهدوء وخصوصية تامة.
          </p>
        </div>

        <div className="pt-2">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center justify-center rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-text"
          >
            العودة إلى اليوم
          </Link>
        </div>
      </Card>
    </div>
  );
}
