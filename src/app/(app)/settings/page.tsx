"use client";
import {AndroidSettings} from "@/components/layout/DeviceDiary";

import React from "react";
import Link from "next/link";
import { Bell, ChevronLeft, Download, LogOut, Palette, Shield, CreditCard } from "lucide-react";
import { LocalDataConfirmation } from "@/components/layout/LocalDataConfirmation";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input, PageHeader, Select } from "@/components/ui/Primitives";
import { MODULE_CATALOG } from "@/lib/constants";
import type { ModuleKey } from "@/types/models";

export default function SettingsPage() {
  const { profile, preferences, updateProfile, updatePreferences, loadDemoData, activeAccessUser, switchAccessCode } = useApp();
  const [confirmClear, setConfirmClear] = React.useState(false);

  async function toggleModule(key: ModuleKey) {
    await updatePreferences({
      enabledModules: {
        ...preferences.enabledModules,
        [key]: !preferences.enabledModules[key],
      },
    });
  }

  return (
    <div className="space-y-4">
      <PageHeader title="الإعدادات" subtitle="خصّصي المظهر واللغة والأقسام." />
      <AndroidSettings/>

      <div className="settings-links">
        {[
          { href: "/reminders?tab=settings", label: "الإشعارات والتذكيرات", icon: Bell },
          { href: "/settings/themes", label: "الألوان والخطوط", icon: Palette },
          { href: "/settings/privacy", label: "الخصوصية وقفل التطبيق", icon: Shield },
          { href: "/settings/export", label: "تصدير البيانات والطباعة", icon: Download },
          { href: "/settings/subscription", label: "العضوية المميّزة", icon: CreditCard },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className="planner-card p-4 flex items-center justify-between hover:border-primary">
              <div className="flex items-center gap-3">
                <Icon className="h-5 w-5 text-primary" />
                <span className="text-sm font-semibold">{item.label}</span>
              </div>
              <ChevronLeft className="h-4 w-4 text-muted ltr:rotate-180" />
            </Link>
          );
        })}
      </div>

      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-ink">التفضيلات العامة</h2>
        <div className="grid gap-3">
          <Field label="اللغة">
            <Select value={profile.preferredLanguage} onChange={(e) => updateProfile({ preferredLanguage: e.target.value as "ar" | "en" | "fr" })}>
              <option value="ar">العربية (RTL)</option>
              <option value="en">English (LTR)</option>
              <option value="fr">Français (LTR)</option>
            </Select>
          </Field>
          <Field label="تاريخ بداية رمضان التقديري">
            <Input type="date" value={preferences.ramadanStartDate} onChange={(e) => updatePreferences({ ramadanStartDate: e.target.value })} />
          </Field>
        </div>
        <div className="space-y-2 text-sm pt-1">
          <label className="flex items-center justify-between rounded-xl bg-bg px-3 py-2.5 cursor-pointer">
            <span>تفعيل التحفيز الاختياري (XP والأوسمة لغير العبادات)</span>
            <input type="checkbox" checked={preferences.gamificationEnabled} onChange={(e) => updatePreferences({ gamificationEnabled: e.target.checked })} />
          </label>
          <label className="flex items-center justify-between rounded-xl bg-bg px-3 py-2.5 cursor-pointer">
            <span>تقليل الحركة</span>
            <input type="checkbox" checked={preferences.reducedMotion} onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })} />
          </label>
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-ink">أقسام مفكّرتي</h2>
        <p className="text-xs text-muted">اختاري الأقسام التي تودّين إظهارها.</p>
        <div className="module-switches">
          {MODULE_CATALOG.map((m) => (
            <label key={m.key} className="flex items-center justify-between rounded-xl bg-bg px-3 py-2.5 cursor-pointer">
              <span>{m.ar}</span>
              <input type="checkbox" checked={preferences.enabledModules[m.key]} onChange={() => toggleModule(m.key)} />
            </label>
          ))}
        </div>
      </Card>

      {(typeof window === "undefined" || !window.My2027Android) && <Card className="space-y-3 border-primary/30">
        <h2 className="text-sm font-bold text-ink">حساب كود الدخول</h2>
        <p className="text-xs text-muted leading-relaxed">
          بياناتكِ معزولة ومخزّنة بشكل مستقل عن أي مستخدمة أخرى. عند تسجيل الخروج من الكود تبقى بياناتكِ محفوظة على هذا الجهاز ولن تظهر لأي كود آخر.
          {activeAccessUser?.label ? ` (الحساب الحالي: ${activeAccessUser.label})` : ""}
        </p>
        <Button size="sm" variant="secondary" onClick={switchAccessCode}>
          <LogOut className="h-4 w-4" />
          تسجيل الخروج / تبديل الكود
        </Button>
      </Card>}

      <Card className="space-y-3 border-danger/60">
        <h2 className="text-sm font-bold text-ink">البيانات المحلية والنسخة التجريبية</h2>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={loadDemoData}>تحميل بيانات تجريبية اختيارية</Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => setConfirmClear(true)}
          >
            مسح بيانات الجهاز والحساب المحلي
          </Button>
        </div>
      </Card>
      {confirmClear && <LocalDataConfirmation action="clear" onClose={() => setConfirmClear(false)} />}
    </div>
  );
}
