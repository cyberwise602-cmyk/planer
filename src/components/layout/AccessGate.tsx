"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, KeyRound, Lock, Share, Smartphone, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { diaryImage } from "@/components/ui/DiaryArt";
import {
  clearCachedActiveUser,
  getCachedActiveUser,
  getOrCreateDeviceId,
  isStandaloneDisplayMode,
  setCachedActiveUser,
  ACTIVE_USER_CHANGE_EVENT,
  ACTIVE_USER_STORAGE_KEY,
} from "@/lib/access/client";

const SESSION_CHECK_MS = 15_000;

type GateStatus = "unavailable" | "checking" | "browser_blocked" | "needs_code" | "authorized";
type Device = "android" | "ios" | "desktop";
type InstallEvent = Event & { prompt: () => Promise<void> };

export function AccessGate({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<GateStatus>("checking");
  const [device, setDevice] = useState<Device>("desktop");
  const [installPrompt, setInstallPrompt] = useState<InstallEvent | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [revokedNotice, setRevokedNotice] = useState(false);

  const pendingCheck = useRef<AbortController | null>(null);

  const cancelCheck = useCallback(() => {
    pendingCheck.current?.abort();
    pendingCheck.current = null;
  }, []);

  const checkSession = useCallback(async () => {
    if (!isStandaloneDisplayMode()) {
      cancelCheck();
      setStatus("browser_blocked");
      return;
    }
    if (pendingCheck.current) return;
    const request = new AbortController();
    pendingCheck.current = request;
    const timeout = window.setTimeout(() => request.abort(), 10_000);
    try {
      const res = await fetch("/api/access/session", { cache: "no-store", signal: request.signal });
      if (pendingCheck.current !== request) return;
      if (res.status === 401 || res.status === 403) {
        setRevokedNotice(res.status === 403);
        clearCachedActiveUser();
        setStatus("needs_code");
        return;
      }
      if (!res.ok) throw new Error("Session unavailable");
      const user = await res.json();
      if (pendingCheck.current !== request) return;
      if (!user?.active || !user.userId || !user.codeId) throw new Error("Invalid session response");
      const cached = getCachedActiveUser();
      if (cached?.userId !== user.userId || cached?.codeId !== user.codeId || cached?.mode !== user.mode) {
        setCachedActiveUser({
          userId: user.userId,
          codeId: user.codeId,
          label: user.label || "مستخدمة",
          mode: user.mode,
          activatedAt: new Date().toISOString(),
        });
      }
      setRevokedNotice(false);
      setStatus("authorized");
    } catch {
      if (pendingCheck.current === request) setStatus("unavailable");
    } finally {
      window.clearTimeout(timeout);
      if (pendingCheck.current === request) pendingCheck.current = null;
    }
  }, [cancelCheck]);

  useEffect(() => {
    if (status !== "authorized" && status !== "unavailable") return;
    const refresh = () => {
      if (!document.hidden) void checkSession();
    };
    const offline = () => {
      cancelCheck();
      setStatus("unavailable");
    };
    const timer = window.setInterval(refresh, SESSION_CHECK_MS);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", offline);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", offline);
    };
  }, [status, checkSession, cancelCheck]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const ios =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setDevice(ios ? "ios" : /Android/.test(navigator.userAgent) ? "android" : "desktop");

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      void checkSession();
    };
    const onUserChange = (event: Event) => {
      const detail = event instanceof CustomEvent ? event.detail : getCachedActiveUser();
      if (!detail && isStandaloneDisplayMode()) {
        cancelCheck();
        setStatus("needs_code");
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== ACTIVE_USER_STORAGE_KEY && event.key !== null) return;
      cancelCheck();
      if (!getCachedActiveUser()) {
        onUserChange(event);
      } else {
        setStatus("checking");
        void checkSession();
      }
    };

    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const onDisplayChange = () => checkSession();

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener(ACTIVE_USER_CHANGE_EVENT, onUserChange);
    window.addEventListener("storage", onStorage);
    standaloneQuery.addEventListener?.("change", onDisplayChange);

    checkSession();

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      cancelCheck();
      window.removeEventListener(ACTIVE_USER_CHANGE_EVENT, onUserChange);
      window.removeEventListener("storage", onStorage);
      standaloneQuery.removeEventListener?.("change", onDisplayChange);
    };
  }, [checkSession, cancelCheck]);

  async function handleInstall() {
    if (!installPrompt) return;
    try {
      await installPrompt.prompt();
    } catch {
      // user cancelled or unavailable
    } finally {
      setInstallPrompt(null);
    }
  }

  async function handleActivate(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    const cleaned = codeInput.trim();
    if (!cleaned) {
      setErrorMsg("أدخلي كود الدخول المرسل من الأدمن.");
      return;
    }

    cancelCheck();
    setSubmitting(true);
    try {
      const res = await fetch("/api/access/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: cleaned, deviceId: getOrCreateDeviceId() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        setErrorMsg(json?.error || "كود الدخول غير صحيح.");
        return;
      }
      setCachedActiveUser({
        userId: json.userId,
        codeId: json.codeId,
        label: json.label || "مستخدمة",
        mode: json.mode || "stateless",
        activatedAt: new Date().toISOString(),
      });
      setCodeInput("");
      setRevokedNotice(false);
      setStatus("authorized");
    } catch {
      setErrorMsg("تعذر الاتصال بالخادم. تأكدي من اتصال الإنترنت لأول تفعيل.");
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "authorized") {
    return <>{children}</>;
  }

  if (status === "unavailable") {
    return (
      <main dir="rtl" lang="ar" className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#FFF9F8] text-[#442730] text-center p-6">
        <Lock className="h-8 w-8 text-[#B83F63]" />
        <p role="alert">تعذّر التحقق من كود الدخول. تأكدي من اتصال الإنترنت للمتابعة.</p>
        <button type="button" onClick={checkSession} className="rounded-xl bg-[#B83F63] px-5 py-3 text-white">
          إعادة المحاولة
        </button>
      </main>
    );
  }

  if (status === "checking") {
    return (
      <div
        dir="rtl"
        lang="ar"
        className="min-h-screen flex flex-col items-center justify-center bg-[#FFF9F8] text-[#442730] p-6"
      >
        <img src={diaryImage("bow")} alt="" width={64} height={64} className="mb-4 animate-pulse" />
        <div className="flex items-center gap-2 text-sm text-[#80606A]">
          <Loader2 className="h-4 w-4 animate-spin text-[#B83F63]" />
          <span>جاري التحقق...</span>
        </div>
      </div>
    );
  }

  if (status === "browser_blocked") {
    return (
      <main
        dir="rtl"
        lang="ar"
        className="min-h-screen flex items-center justify-center bg-[#FFF9F8] text-[#442730] px-4 py-10"
      >
        <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-[0_20px_50px_-24px_rgba(184,63,99,0.28)] border border-[#B83F63]/15 space-y-5 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FCEAF0] text-[#B83F63]">
            <Smartphone className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold text-[#442730]">يجب تثبيت التطبيق أولاً</h1>
            <p className="text-sm leading-relaxed text-[#80606A]">
              لا يمكن استخدام <strong className="text-[#442730]">MY 2027</strong> مباشرةً من المتصفح.
              احفظي الموقع على الشاشة الرئيسية كتطبيق (دون الحاجة لملف APK)، ثم افتحيه من أيقونة التطبيق وأدخلي كود الدخول.
            </p>
          </div>

          {installPrompt && device !== "ios" && (
            <button
              type="button"
              onClick={handleInstall}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#B83F63] text-white font-semibold text-sm shadow-sm hover:opacity-95 transition"
            >
              <Download className="h-4 w-4" />
              تثبيت التطبيق الآن
            </button>
          )}

          <div className="rounded-2xl bg-[#FFF9F8] border border-[#B83F63]/12 p-4 text-right text-xs leading-relaxed space-y-2 text-[#442730]">
            {device === "ios" ? (
              <>
                <p className="font-bold text-[#B83F63]">خطوات التثبيت على آيفون (Safari):</p>
                <ol className="list-decimal list-inside space-y-1.5 text-[#5D3C46]">
                  <li>افتحي الرابط في متصفح <strong>Safari</strong>.</li>
                  <li>
                    اضغطي على زر <strong>مشاركة</strong>{" "}
                    <Share className="inline h-3.5 w-3.5 text-[#B83F63]" /> بالأسفل.
                  </li>
                  <li>اختاري <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</li>
                  <li>افتحي التطبيق من أيقونته على الشاشة الرئيسية.</li>
                </ol>
              </>
            ) : device === "android" ? (
              <>
                <p className="font-bold text-[#B83F63]">خطوات التثبيت على أندرويد (Chrome):</p>
                <ol className="list-decimal list-inside space-y-1.5 text-[#5D3C46]">
                  <li>اضغطي قائمة المتصفح <strong>⋮</strong> في الأعلى.</li>
                  <li>اختاري <strong>«تثبيت التطبيق»</strong> أو <strong>«إضافة إلى الشاشة الرئيسية»</strong>.</li>
                  <li>أكّدي التثبيت ثم افتحي التطبيق من أيقونته.</li>
                </ol>
              </>
            ) : (
              <>
                <p className="font-bold text-[#B83F63]">خطوات التثبيت على الكمبيوتر:</p>
                <ol className="list-decimal list-inside space-y-1.5 text-[#5D3C46]">
                  <li>افتحي الموقع في <strong>Chrome</strong> أو <strong>Edge</strong>.</li>
                  <li>اضغطي أيقونة التثبيت في شريط العنوان أو قائمة المتصفح.</li>
                  <li>افتحي التطبيق من نافذته المستقلة.</li>
                </ol>
              </>
            )}
          </div>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#B83F63] hover:underline"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            العودة إلى الصفحة الرئيسية
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      dir="rtl"
      lang="ar"
      className="min-h-screen flex items-center justify-center bg-[#FFF9F8] text-[#442730] px-4 py-10"
    >
      <div className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-[0_20px_50px_-24px_rgba(184,63,99,0.28)] border border-[#B83F63]/15 space-y-5 text-center">
        <div className="mx-auto flex flex-col items-center gap-2">
          <img src={diaryImage("bow")} alt="" width={58} height={58} />
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCEAF0] text-[#B83F63]">
            <Lock className="h-6 w-6" />
          </div>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-[#442730]">أدخلي كود الدخول</h1>
          <p className="text-xs leading-relaxed text-[#80606A]">
            الدخول مقتصر على الأكواد الصادرة من الأدمن فقط. بيانات كل كود معزولة تمامًا عن باقي المستخدمات.
          </p>
        </div>

        {revokedNotice && (
          <div className="rounded-xl bg-[#FCEAF0] border border-[#ac2948]/25 px-3 py-2 text-xs text-[#ac2948]">
            لم يعد الكود السابق صالحًا. تم تسجيل خروجكِ. أدخلي كودًا جديدًا للمتابعة.
          </div>
        )}

        <form onSubmit={handleActivate} className="space-y-3 text-right">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#442730] flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-[#B83F63]" />
              كود التفعيل الخاص بكِ
            </span>
            <input
              type="text"
              dir="ltr"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="MY27-XXXX-XXXX"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="w-full min-h-[48px] rounded-2xl border border-[#B83F63]/25 bg-[#FFF9F8] px-4 text-center font-mono text-sm tracking-wider text-[#442730] placeholder:text-[#80606A]/50 focus:border-[#B83F63] focus:outline-none focus:ring-2 focus:ring-[#B83F63]/15"
            />
          </label>

          {errorMsg && (
            <p className="text-xs text-[#ac2948] font-medium text-center" role="alert">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#B83F63] text-white font-semibold text-sm shadow-sm hover:opacity-95 disabled:opacity-60 transition"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                جاري التحقق...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                تفعيل والدخول
              </>
            )}
          </button>
        </form>

        <p className="text-[11px] text-[#80606A]">
          لا تملكين كودًا؟ تواصلي مع الأدمن للحصول على كود خاص بكِ.
        </p>
      </div>
    </main>
  );
}
