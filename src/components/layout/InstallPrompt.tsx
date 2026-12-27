"use client";

import React, { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";
import { BottomSheet, Button } from "@/components/ui/Primitives";
import { BotanicalMark } from "@/components/ui/Illustrations";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallAppButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone || window.My2027Android) {
      setInstalled(true);
      return;
    }
    const ua = navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua) && !/crios|fxios/.test(ua));

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", handler);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  async function handleInstall() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") setDeferredPrompt(null);
      return;
    }
    setGuideOpen(true);
  }

  return (
    <div className="spread text-sm">تثبيت التطبيق على الهاتف
      <button
        type="button"
        onClick={handleInstall}
        aria-label="تثبيت التطبيق على الهاتف"
        title="تثبيت التطبيق"
        className="flex h-10 w-10 items-center justify-center rounded-2xl text-primary bg-primary/10 hover:bg-primary/18 cursor-pointer active:scale-95 transition-transform"
      >
        <Download className="h-[18px] w-[18px]" />
      </button>

      <BottomSheet open={guideOpen} onClose={() => setGuideOpen(false)} title="تثبيت MY 2027 كتطبيق">
        <div className="space-y-4 text-sm">
          <div className="flex items-center gap-3 rounded-2xl bg-surface-alt p-3.5">
            <BotanicalMark className="h-12 w-12 shrink-0" />
            <div>
              <p className="font-bold text-ink">MY 2027</p>
              <p className="text-xs text-muted">افتحه بملء الشاشة مثل أي تطبيق هاتف وبدون متصفح.</p>
            </div>
          </div>

          {isIOS ? (
            <div className="space-y-2 rounded-2xl border border-line bg-bg p-4 text-xs leading-relaxed text-ink">
              <p className="font-bold flex items-center gap-1.5">
                <Share className="h-4 w-4 text-primary" />
                على iPhone / Safari:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-muted">
                <li>اضغط على زر <strong>المشاركة</strong> في أسفل المتصفح.</li>
                <li>مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
                <li>اضغط <strong>إضافة</strong> ليظهر كتطبيق مستقل.</li>
              </ol>
            </div>
          ) : (
            <div className="space-y-2 rounded-2xl border border-line bg-bg p-4 text-xs leading-relaxed text-ink">
              <p className="font-bold">على Android / Chrome أو المتصفح:</p>
              <ol className="list-decimal list-inside space-y-1 text-muted">
                <li>اضغط قائمة المتصفح (النقاط الثلاث ⋮).</li>
                <li>اختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
                <li>سيعمل بملء الشاشة مع أيقونة مستقلة ودعم العمل دون إنترنت.</li>
              </ol>
            </div>
          )}

          <Button className="w-full" onClick={() => setGuideOpen(false)}>حسنًا</Button>
        </div>
      </BottomSheet>
    </div>
  );
}
