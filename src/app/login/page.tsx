"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input } from "@/components/ui/Primitives";
import { BotanicalMark } from "@/components/ui/Illustrations";
import { cloudRequest } from "@/lib/db/cloud";

import { AccessGate } from "@/components/layout/AccessGate";

export default function LoginPage() {
  return <AccessGate><AccountForm /></AccessGate>;
}

function AccountForm() {
  const router = useRouter();
  const { dict, cloudAvailable, updateProfile, notify } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await cloudRequest("sign-in/email", { email, password });
      if (!result?.user) throw Error("تعذّر تسجيل الدخول.");
      await updateProfile({ id: result.user.id, email: result.user.email, isGuest: false });
      notify("مرحبًا بعودتك!");
      router.push("/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    try {
      const result = await cloudRequest("sign-in/social", {
        provider: "google", callbackURL: window.location.origin + "/dashboard", disableRedirect: true,
      });
      if (!result?.url) throw Error("تسجيل الدخول عبر Google غير متاح.");
      window.location.assign(result.url);
    } catch (err) {
      setError((err as Error).message);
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
          <h1 className="text-lg font-bold text-ink">{dict.auth.login}</h1>
          <p className="text-xs text-muted">{dict.tagline}</p>
        </div>

        {!cloudAvailable ? (
          <div className="rounded-2xl border border-accent/40 bg-accent/15 p-3.5 text-xs text-ink leading-relaxed">
            {dict.auth.cloudUnavailable}
          </div>
        ) : null}

        <form onSubmit={handleLogin} className="space-y-3.5">
          <Field label={dict.auth.email}>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </Field>
          <Field label={dict.auth.password}>
            <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </Field>
          {error ? <p className="text-xs text-danger">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={loading || !cloudAvailable}>
            {loading ? dict.common.loading : dict.auth.login}
          </Button>
        </form>

        <Button type="button" variant="outline" className="w-full" disabled={!cloudAvailable} onClick={handleGoogle}>
          {dict.auth.google}
        </Button>

        <div className="border-t border-line pt-4 space-y-2.5 text-center">
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => router.push("/dashboard")}
          >
            {dict.auth.guestCta}
          </Button>
          <div className="flex items-center justify-between text-xs text-muted pt-1">
            <Link href="/register" className="text-primary hover:underline">إنشاء حساب جديد</Link>
            <Link href="/forgot-password" className="hover:underline">نسيت كلمة المرور؟</Link>
          </div>
        </div>
      </Card>
    </main>
  );
}
