"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, Input } from "@/components/ui/Primitives";
import { hashPinWithSalt } from "@/lib/utils";

export function PrivacyGate({
  moduleKey,
  children,
}: {
  moduleKey: "journal" | "cycle" | "dua";
  children: React.ReactNode;
}) {
  const { preferences, privacyUnlocked, unlockPrivacy } = useApp();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const isLocked =
    Boolean(preferences.privacyLockHash) &&
    preferences.privacyLockModules.includes(moduleKey) &&
    !privacyUnlocked;

  if (!isLocked) return <>{children}</>;

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    const { hash } = await hashPinWithSalt(pin, preferences.privacyLockSalt);
    if (hash === preferences.privacyLockHash) {
      setError("");
      unlockPrivacy();
    } else {
      setError("رمز القفل غير صحيح.");
    }
  }

  return (
    <Card className="mx-auto my-8 max-w-sm text-center space-y-4">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 text-primary">
        <Lock className="h-6 w-6" />
      </div>
      <div>
        <h2 className="text-lg font-bold text-ink">هذا القسم مقفل لحماية خصوصيتك</h2>
        <p className="mt-1 text-xs text-muted">أدخل رمز القفل المحلي الذي قمت بضبطه في إعدادات الخصوصية.</p>
      </div>
      <form onSubmit={handleUnlock} className="space-y-3">
        <Input
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="••••"
          className="text-center tracking-widest"
        />
        {error ? <p className="text-xs text-danger">{error}</p> : null}
        <Button type="submit" className="w-full">
          فتح القسم
        </Button>
      </form>
    </Card>
  );
}
