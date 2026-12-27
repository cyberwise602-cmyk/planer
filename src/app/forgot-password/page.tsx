"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input } from "@/components/ui/Primitives";
import { getSupabaseBrowserClient } from "@/lib/db/supabase";

export default function ForgotPasswordPage() {
  const { dict, supabaseAvailable } = useApp();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setError("");
    const sb = getSupabaseBrowserClient();
    if (!sb) {
      setError("استعادة كلمة المرور عبر البريد الإلكتروني متاحة عند تفعيل Supabase.");
      return;
    }
    const { error: err } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    if (err) setError(err.message);
    else setMsg("تم إرسال رابط إعادة التعيين إلى بريدك الإلكتروني إن كان مسجلاً.");
  }

  return (
    <main className="app-shell-frame flex items-center justify-center p-4">
      <Card className="w-full space-y-4 p-6">
        <h1 className="text-lg font-bold text-ink">{dict.auth.forgot}</h1>
        {!supabaseAvailable ? (
          <p className="rounded-2xl bg-surface-alt p-3 text-xs text-muted">{dict.auth.noSupabaseNote}</p>
        ) : null}
        <form onSubmit={handleSubmit} className="space-y-3">
          <Field label={dict.auth.email}>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </Field>
          {error ? <p className="text-xs text-danger">{error}</p> : null}
          {msg ? <p className="text-xs text-success">{msg}</p> : null}
          <Button type="submit" className="w-full">إرسال رابط الاستعادة</Button>
        </form>
        <div className="text-center text-xs">
          <Link href="/login" className="text-primary hover:underline">العودة لتسجيل الدخول</Link>
        </div>
      </Card>
    </main>
  );
}
