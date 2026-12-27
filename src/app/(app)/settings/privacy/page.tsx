"use client";

import React, { useState } from "react";
import { Lock, ShieldCheck, Unlock } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input, PageHeader } from "@/components/ui/Primitives";
import { hashPinWithSalt } from "@/lib/utils";

export default function PrivacySettingsPage() {
  const { preferences, updatePreferences, lockPrivacy, auditLog, logAudit, notify } = useApp();
  const [pin, setPin] = useState("");

  async function setLockPin(e: React.FormEvent) {
    e.preventDefault();
    if (pin.length < 4) {
      notify("أدخل رمزًا من 4 أرقام أو أكثر.", "warning");
      return;
    }
    const { hash, salt } = await hashPinWithSalt(pin);
    await updatePreferences({ privacyLockHash: hash, privacyLockSalt: salt });
    await logAudit("privacy_lock_set", "security", "Local privacy PIN configured");
    setPin("");
    lockPrivacy();
    notify("تم تفعيل القفل المحلي للأقسام الخاصة.");
  }

  async function removeLock() {
    await updatePreferences({ privacyLockHash: undefined, privacyLockSalt: undefined });
    await logAudit("privacy_lock_removed", "security", "Local privacy PIN removed");
    notify("تمت إزالة القفل المحلي.");
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="الخصوصية والأمان"
        subtitle="بياناتك مشفّرة أثناء النقل (HTTPS) ومحفوظة محليًا بعزل — ولا ندّعي تشفيرًا طرفيًا غير مطبّق فعليًا."
        backHref="/settings"
      />

      <Card className="space-y-3">
        <div className="flex items-center gap-2">
          {preferences.privacyLockHash ? <Lock className="h-5 w-5 text-primary" /> : <Unlock className="h-5 w-5 text-muted" />}
          <h2 className="text-sm font-bold text-ink">قفل محلي اختياري برمز PIN (SHA-256 مملّح)</h2>
        </div>
        <p className="text-xs text-muted">يحمي اليوميات، دفتر الدعاء، ومتتبع الدورة داخل هذا المتصفح.</p>
        <form onSubmit={setLockPin} className="flex flex-wrap gap-2 items-end">
          <Field label={preferences.privacyLockHash ? "تغيير الرمز" : "رمز جديد (4+ أرقام)"} className="flex-1 min-w-[160px]">
            <Input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••" />
          </Field>
          <Button type="submit">{preferences.privacyLockHash ? "تحديث الرمز" : "تفعيل القفل"}</Button>
          {preferences.privacyLockHash ? (
            <Button type="button" variant="outline" onClick={removeLock}>إلغاء القفل</Button>
          ) : null}
        </form>
      </Card>

      <Card className="space-y-2.5 text-sm">
        <h2 className="text-sm font-bold text-ink flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" />موافقات المساعد الذكي (مفصولة وصريحة)</h2>
        {(
          [
            ["core", "بيانات التخطيط الأساسية"],
            ["journal", "اليوميات الشخصية"],
            ["finance", "السجلات المالية"],
            ["health", "السجلات الصحية"],
            ["spiritual", "التأملات الروحانية"],
            ["cycle", "الدورة الشهرية"],
          ] as const
        ).map(([k, label]) => (
          <label key={k} className="flex items-center justify-between rounded-xl bg-bg px-3 py-2 cursor-pointer">
            <span>{label}</span>
            <input
              type="checkbox"
              checked={preferences.aiConsent[k]}
              onChange={(e) => updatePreferences({ aiConsent: { ...preferences.aiConsent, [k]: e.target.checked } })}
            />
          </label>
        ))}
      </Card>

      <Card className="space-y-2">
        <h2 className="text-sm font-bold text-ink">سجل الأحداث الأمنية (دون أي نصوص خاصة)</h2>
        {auditLog.length === 0 ? (
          <p className="text-xs text-muted">لا توجد أحداث مسجلة بعد.</p>
        ) : (
          <div className="space-y-1.5 text-xs">
            {auditLog.slice(0, 15).map((a) => (
              <div key={a.id} className="flex justify-between rounded-xl bg-bg px-3 py-2">
                <span>{a.summary}</span>
                <span className="text-muted">{a.timestamp.slice(0, 16).replace("T", " ")}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
