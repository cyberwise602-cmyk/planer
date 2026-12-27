"use client";

import React, { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input, PageHeader, Textarea } from "@/components/ui/Primitives";
import { uid } from "@/lib/utils";

export default function HelpPage() {
  const { profile, data, activeAccessUser, upsertItem, notify } = useApp();
  const [email, setEmail] = useState(profile.email || "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();
    if (cleanSubject.length < 2 || cleanMessage.length < 5) {
      notify("يرجى كتابة موضوع ورسالة واضحة (5 أحرف على الأقل).", "warning");
      return;
    }

    setSending(true);
    const now = new Date().toISOString();
    await upsertItem("supportTickets", {
      id: uid(),
      userId: profile.id,
      email: email.trim() || undefined,
      subject: cleanSubject,
      message: cleanMessage,
      status: "open",
      createdAt: now,
      updatedAt: now,
    });

    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          subject: cleanSubject,
          message: cleanMessage,
          senderLabel: profile.fullName?.trim() || activeAccessUser?.label || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.persisted) {
        notify("تم إرسال رسالتك إلى فريق الدعم بنجاح.");
      } else if (res.ok) {
        notify("تم حفظ الرسالة محليًا. لم يُربط صندوق الدعم السحابي (Supabase) بعد.", "info");
      } else {
        notify(json?.error || "تم حفظ الرسالة محليًا، تعذر إرسالها للخادم.", "warning");
      }
    } catch {
      notify("تم حفظ رسالتك محليًا؛ يرجى المحاولة عند توفر الإنترنت.", "warning");
    } finally {
      setSubject("");
      setMessage("");
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="المساعدة والدعم" subtitle="إرشادات استخدام التطبيق، والتواصل المباشر مع الإدارة." />

      <Card className="space-y-3 text-sm leading-relaxed">
        <h2 className="font-bold text-ink">كيف أثبّت MY 2027 على هاتفي؟</h2>
        <p className="text-muted text-xs">
          <strong>Android / Chrome:</strong> افتح قائمة المتصفح واختر «تثبيت التطبيق / Install app».<br />
          <strong>iPhone / Safari:</strong> اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية / Add to Home Screen».
        </p>
        <h2 className="font-bold text-ink pt-2">حدود العمل دون اتصال والإشعارات</h2>
        <p className="text-muted text-xs">
          تُحفظ تغييراتك محليًا فورًا حتى عند انقطاع الإنترنت. الميزات التي تعتمد على الشبكة (إرسال رسائل الدعم، المساعد الذكي، والمزامنة السحابية) تعرض حالة واضحة عند عدم الاتصال.
        </p>
      </Card>

      <Card>
        <h2 className="text-sm font-bold text-ink mb-3">إرسال رسالة دعم</h2>
        <form onSubmit={submitTicket} className="space-y-3">
          <Field label="البريد الإلكتروني للتواصل (اختياري)">
            <Input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          </Field>
          <Field label="الموضوع">
            <Input required minLength={2} maxLength={160} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="مثال: استفسار أو مشكلة تقنية" />
          </Field>
          <Field label="الرسالة">
            <Textarea required minLength={5} maxLength={3000} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="اكتبي تفاصيل رسالتكِ هنا..." />
          </Field>
          <Button type="submit" disabled={sending}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            إرسال الرسالة
          </Button>
        </form>
      </Card>

      {data.supportTickets.length > 0 && (
        <Card className="space-y-2.5">
          <h2 className="text-sm font-bold text-ink">رسائلي السابقة ({data.supportTickets.length})</h2>
          <div className="space-y-2">
            {data.supportTickets.slice(0, 10).map((t) => (
              <div key={t.id} className="rounded-xl bg-bg p-3 text-xs border border-line space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-ink">{t.subject}</p>
                  <span className="text-[10px] text-muted">{t.createdAt.slice(0, 10)}</span>
                </div>
                <p className="text-muted whitespace-pre-wrap">{t.message}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
