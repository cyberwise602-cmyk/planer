"use client";

import React, { useState } from "react";
import { Send } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { Button, Card, Field, Input, PageHeader, Textarea } from "@/components/ui/Primitives";
import { uid } from "@/lib/utils";

export default function HelpPage() {
  const { profile, upsertItem, notify } = useApp();
  const [email, setEmail] = useState(profile.email || "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  async function submitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    const now = new Date().toISOString();
    await upsertItem("supportTickets", {
      id: uid(),
      userId: profile.id,
      email: email.trim() || undefined,
      subject: subject.trim(),
      message: message.trim(),
      status: "open",
      createdAt: now,
      updatedAt: now,
    });
    fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, subject, message }),
    }).catch(() => {});
    setSubject("");
    setMessage("");
    notify("تم حفظ طلب المساعدة.");
  }

  return (
    <div className="space-y-4">
      <PageHeader title="المساعدة والدعم" subtitle="إرشادات استخدام التطبيق، حدود المتصفح، والتواصل مع الدعم." />

      <Card className="space-y-3 text-sm leading-relaxed">
        <h2 className="font-bold text-ink">كيف أثبّت MY 2027 على هاتفي؟</h2>
        <p className="text-muted text-xs">
          <strong>Android / Chrome:</strong> افتح قائمة المتصفح واختر «تثبيت التطبيق / Install app».<br />
          <strong>iPhone / Safari:</strong> اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية / Add to Home Screen».
        </p>
        <h2 className="font-bold text-ink pt-2">حدود العمل دون اتصال والإشعارات</h2>
        <p className="text-muted text-xs">
          تُحفظ تغييراتك محليًا فورًا حتى عند انقطاع الإنترنت. الميزات التي تعتمد على الشبكة (المساعد الذكي والمزامنة السحابية) تعرض حالة واضحة عند عدم الاتصال.
        </p>
      </Card>

      <Card>
        <h2 className="text-sm font-bold text-ink mb-3">إرسال رسالة دعم</h2>
        <form onSubmit={submitTicket} className="space-y-3">
          <Field label="البريد الإلكتروني (اختياري)"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="الموضوع"><Input required value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>
          <Field label="الرسالة"><Textarea required value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
          <Button type="submit"><Send className="h-4 w-4" />إرسال الطلب</Button>
        </form>
      </Card>
    </div>
  );
}
