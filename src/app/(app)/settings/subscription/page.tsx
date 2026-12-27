"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Badge, Button, Card, Field, Input, PageHeader } from "@/components/ui/Primitives";

export default function SubscriptionPage() {
  const { preferences, notify } = useApp();
  const [promo, setPromo] = useState("");
  const [billing, setBilling] = useState<"monthly" | "yearly" | "lifetime">("yearly");

  return (
    <div className="space-y-4">
      <PageHeader title="الاشتراك والباقات" subtitle="وعدنا: لن نحجب بياناتك الشخصية أو نمنعك من تصديرها أبدًا حتى لو انتهى الاشتراك." backHref="/settings" />

      <Card className="border-warning/30 bg-warning/10 text-xs leading-relaxed text-ink">
        <strong>تنويه شفاف:</strong> بوابة الدفع الحية غير مفعلة في هذه البيئة (<code>PAYMENT_PROVIDER</code> غير مضبوط). لا يتم تنفيذ أي مدفوعات وهمية أو خصومات.
      </Card>

      <div className="flex gap-2">
        {(
          [
            ["monthly", "شهري"],
            ["yearly", "سنوي (أفضل قيمة)"],
            ["lifetime", "مدى الحياة"],
          ] as const
        ).map(([k, label]) => (
          <Button key={k} size="sm" variant={billing === k ? "primary" : "secondary"} onClick={() => setBilling(k)}>
            {label}
          </Button>
        ))}
      </div>

      <div className="grid gap-4">
        <Card className="space-y-3">
          <div className="flex justify-between">
            <h2 className="text-lg font-bold">المجانية</h2>
            {preferences.planSlug === "free" ? <Badge tone="success">خطتك الحالية</Badge> : null}
          </div>
          <p className="text-2xl font-bold text-primary">0 دج</p>
          <ul className="space-y-1.5 text-sm">
            {["التخطيط الكامل والتقويم والمهام والأهداف", "العادات والمخطط الروحي ورمضان", "اليوميات وحديقة المزاج والمالية", "التخزين المحلي والتصدير الكامل"].map((x) => (
              <li key={x} className="flex gap-2"><Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />{x}</li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3 border-primary/50">
          <div className="flex justify-between">
            <h2 className="text-lg font-bold">بريميوم</h2>
            <Badge tone="accent">قابل للتهيئة</Badge>
          </div>
          <p className="text-2xl font-bold text-primary">
            {billing === "monthly" ? "790 دج / شهريًا" : billing === "yearly" ? "6,900 دج / سنويًا" : "$99 مدى الحياة"}
          </p>
          <ul className="space-y-1.5 text-sm">
            {["كل ميزات المجانية", "المساعد الذكي المتقدم (عند ربط مزود AI)", "جميع الثيمات والتصدير المتقدم", "مساحة تخزين سحابية موسعة"].map((x) => (
              <li key={x} className="flex gap-2"><Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />{x}</li>
            ))}
          </ul>
          <div className="flex gap-2 pt-1">
            <Field label="رمز ترويجي (اختياري)" className="flex-1">
              <Input value={promo} onChange={(e) => setPromo(e.target.value)} placeholder="PROMO2027" />
            </Field>
            <Button className="self-end" variant="secondary" onClick={() => notify("الدفع يتطلب إعداد مزود دفع حقيقي (Chargily / Stripe) في البيئة.", "info")}>
              يتطلب تفعيل الدفع
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
