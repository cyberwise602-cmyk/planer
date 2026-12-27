"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input } from "@/components/ui/Primitives";
import { BotanicalMark } from "@/components/ui/Illustrations";
import { getSupabaseBrowserClient } from "@/lib/db/supabase";

export default function RegisterPage() {
  const router = useRouter();
  const { dict, supabaseAvailable, updateProfile, notify } = useApp();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMsg("");
    const sb = getSupabaseBrowserClient();
    if (!sb) {
      await updateProfile({ fullName, email, isGuest: true });
      notify("تم حفظ اسمك محليًا. يمكنك بدء رحلتك الآن.");
      router.push("/onboarding");
      return;
    }
    setLoading(true);
    const { data, error: err } = await sb.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/onboarding`,
      },
    });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }
    if (data.user) {
      await updateProfile({ fullName, email });
      setMsg("تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيد العنوان.");
    }
  }

  return (
    <main className="app-shell-frame flex items-center justify-center p-4">
      <Card className="w-full space-y-5 p-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2">
            <BotanicalMark className="h-10 w-10" />
            <span className="text-xl font-bold text-ink">MY 2027</span>
          </Link>
          <h1 className="text-lg font-bold text-ink">{dict.auth.register}</h1>
        </div>

        {!supabaseAvailable ? (
          <div className="rounded-2xl border border-accent/40 bg-accent/15 p-3.5 text-xs text-ink leading-relaxed">
            {dict.auth.noSupabaseNote}
          </div>
        ) : null}

        <form onSubmit={handleRegister} className="space-y-3.5">
          <Field label={dict.auth.fullName}>
            <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="مثال: سارة / أمين" />
          </Field>
          <Field label={dict.auth.email}>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </Field>
          <Field label={dict.auth.password}>
            <Input type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8 أحرف على الأقل" />
          </Field>
          {error ? <p className="text-xs text-danger">{error}</p> : null}
          {msg ? <p className="text-xs text-success">{msg}</p> : null}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? dict.common.loading : supabaseAvailable ? dict.auth.register : "حفظ محليًا والبدء"}
          </Button>
        </form>

        <div className="text-center text-xs text-muted">
          لديك حساب بالفعل؟ <Link href="/login" className="text-primary hover:underline">تسجيل الدخول</Link>
        </div>
      </Card>
    </main>
  );
}
