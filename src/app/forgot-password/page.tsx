"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input } from "@/components/ui/Primitives";
import { cloudRequest } from "@/lib/db/cloud";

import { AccessGate } from "@/components/layout/AccessGate";

export default function ForgotPasswordPage() {
  return <AccessGate><AccountForm /></AccessGate>;
}

function AccountForm() {
  const { dict, cloudAvailable } = useApp();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token") || "");
    if (params.has("error")) setError("رابط الاستعادة منتهي الصلاحية.");
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setError("");
    try {
      if (token) {
        await cloudRequest("reset-password", { token, newPassword });
        setMsg("تم تحديث كلمة المرور. يمكنك تسجيل الدخول الآن.");
        setNewPassword("");
        window.history.replaceState(null, "", "/forgot-password");
        setToken("");
      } else {
        await cloudRequest("request-password-reset", { email, redirectTo: window.location.origin + "/forgot-password" });
        setMsg("تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني إن كان مسجلاً.");
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <main className="app-shell-frame flex items-center justify-center p-4">
      <Card className="w-full space-y-4 p-6">
        <h1 className="text-lg font-bold text-ink">{dict.auth.forgot}</h1>
        {!cloudAvailable ? (
          <p className="rounded-2xl bg-surface-alt p-3 text-xs text-muted">{dict.auth.cloudUnavailable}</p>
        ) : null}
        <form onSubmit={handleSubmit} className="space-y-3">
          {token ? <Field label="كلمة المرور الجديدة">
            <Input type="password" minLength={8} required value={newPassword} onChange={e => setNewPassword(e.target.value)} />
          </Field> : <Field label={dict.auth.email}>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </Field>}
          {error ? <p className="text-xs text-danger">{error}</p> : null}
          {msg ? <p className="text-xs text-success">{msg}</p> : null}
          <Button type="submit" disabled={!cloudAvailable} className="w-full">{token ? "تحديث كلمة المرور" : "إرسال رابط الاستعادة"}</Button>
        </form>
        <div className="text-center text-xs">
          <Link href="/login" className="text-primary hover:underline">العودة لتسجيل الدخول</Link>
        </div>
      </Card>
    </main>
  );
}
