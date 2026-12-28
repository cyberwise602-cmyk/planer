"use client";

import React from "react";
import { Check, Crown } from "lucide-react";
import { Badge, Card, PageHeader } from "@/components/ui/Primitives";

const INCLUDED_FEATURES = [
  "التخطيط الكامل والتقويم والمهام والأهداف",
  "العادات والمخطط الروحي والقرآن ورمضان",
  "اليوميات وحديقة المزاج والامتنان",
  "الصحة والنوم والعناية الذاتية",
  "المالية والميزانيات والأظرف والادخار",
  "جميع الثيمات والخطوط والملصقات",
  "التخزين المحلي المعزول والتصدير والطباعة",
];

export default function SubscriptionPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="العضوية المميّزة"
        subtitle="جميع الميزات والأدوات مفعّلة بالكامل في حسابكِ."
        backHref="/settings"
      />

      <Card className="space-y-4 border-primary/40">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-surface-alt text-primary">
              <Crown className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-ink">عضوية مميّزة</h2>
              <p className="text-xs text-muted">وصول كامل لجميع أقسام المفكّرة</p>
            </div>
          </div>
          <Badge tone="success">مفعّلة</Badge>
        </div>

        <ul className="space-y-2 text-sm pt-1">
          {INCLUDED_FEATURES.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-ink">
              <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
