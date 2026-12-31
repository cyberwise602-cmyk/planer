"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  Power,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Database,
  AlertCircle,
} from "lucide-react";
import { diaryImage } from "@/components/ui/DiaryArt";

interface AccessCodeItem {
  id: string;
  code: string;
  label: string;
  isActive: boolean;
  maxUses: number;
  usesCount: number;
  expiresAt: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  mode: "mongodb" | "stateless";
}

interface SupportTicketItem {
  id: string;
  email: string | null;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  senderLabel: string | null;
  accessCodeId: string | null;
  createdAt: string;
  updatedAt: string;
}

const TICKET_STATUS_LABELS: Record<SupportTicketItem["status"], string> = {
  open: "مفتوحة",
  in_progress: "قيد المتابعة",
  resolved: "تم الحل",
  closed: "مغلقة",
};

const TICKET_STATUS_COLORS: Record<SupportTicketItem["status"], string> = {
  open: "bg-rose-100 text-rose-800",
  in_progress: "bg-amber-100 text-amber-800",
  resolved: "bg-emerald-100 text-emerald-800",
  closed: "bg-stone-200 text-stone-700",
};

const LOCAL_HISTORY_KEY = "my2027_admin_issued_codes_v1";

function loadLocalHistory(): AccessCodeItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalHistory(items: AccessCodeItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

function formatDate(iso: string | null) {
  if (!iso) return "دائم";
  try {
    return new Intl.DateTimeFormat("ar-DZ", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<"codes" | "support">("codes");
  const [mode, setMode] = useState<"mongodb" | "stateless">("stateless");
  const [codes, setCodes] = useState<AccessCodeItem[]>([]);
  const [loadingCodes, setLoadingCodes] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [modeWarning, setModeWarning] = useState("");
  const [health, setHealth] = useState<{ integrations?: Record<string, boolean> } | null>(null);

  const [supportMode, setSupportMode] = useState<"mongodb" | "unconfigured">("unconfigured");
  const [supportError, setSupportError] = useState("");
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [ticketFilter, setTicketFilter] = useState<"all" | SupportTicketItem["status"]>("all");

  const [label, setLabel] = useState("");
  const [maxUses, setMaxUses] = useState(1);
  const [expiresInDays, setExpiresInDays] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const [latestCode, setLatestCode] = useState<AccessCodeItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchCodes = useCallback(async () => {
    setLoadingCodes(true);
    setCreateError("");
    try {
      const res = await fetch("/api/admin/codes", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      setMode(json.mode || "stateless");
      setHealth(prev => ({ integrations: { ...prev?.integrations, mongodb: json.mode === "mongodb" && !json.error } }));
      setModeWarning(json.error || "");
      if (json.error) {
        setCodes(prev => prev.length ? prev : loadLocalHistory());
        return;
      }
      if (json.mode === "mongodb") {
        setCodes([...(Array.isArray(json.codes) ? json.codes : []), ...loadLocalHistory()]);
      } else {
        setCodes(loadLocalHistory());
      }
    } catch {
      setModeWarning("تعذّر تحميل الأكواد من الخادم.");
    } finally {
      setLoadingCodes(false);
    }
  }, []);

  const fetchTickets = useCallback(async () => {
    setLoadingTickets(true);
    try {
      const res = await fetch("/api/admin/support", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      setSupportMode(json.mode || "unconfigured");
      setSupportError(json.error || "");
      setTickets(Array.isArray(json.tickets) ? json.tickets : []);
    } catch {
      setSupportMode("unconfigured");
    } finally {
      setLoadingTickets(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/session", { cache: "no-store" });
        const json = await res.json();
        setAuthenticated(Boolean(json?.authenticated));
        if (json?.authenticated) {
          await Promise.all([fetchCodes(), fetchTickets()]);
        }
      } catch {
        setAuthenticated(false);
      } finally {
        setAuthChecked(true);
      }
    })();
    fetch("/api/health").then((r) => r.json()).then(json => setHealth(prev => ({ integrations: { ...json.integrations, ...prev?.integrations } }))).catch(() => {});
  }, [fetchCodes, fetchTickets]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError("");
    if (!password) {
      setLoginError("أدخل كلمة السر");
      return;
    }
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        setLoginError(json?.error || "كلمة السر غير صحيحة");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      await Promise.all([fetchCodes(), fetchTickets()]);
    } catch {
      setLoginError("تعذر الاتصال بالخادم");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    setAuthenticated(false);
    setCodes([]);
    setTickets([]);
    setLatestCode(null);
  }

  async function handleTicketStatus(id: string, status: SupportTicketItem["status"]) {
    const res = await fetch(`/api/admin/support/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    }
  }

  async function handleDeleteTicket(id: string) {
    const res = await fetch(`/api/admin/support/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setTickets((prev) => prev.filter((t) => t.id !== id));
    }
  }

  async function handleCreateCode(e: React.FormEvent) {
    e.preventDefault();
    if (creating || loadingCodes) return;
    setCreateError("");
    setLatestCode(null);
    setCreating(true);
    try {
      const daysNum = expiresInDays.trim() ? Number(expiresInDays) : null;
      const res = await fetch("/api/admin/codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: label.trim() || "مستخدمة جديدة",
          maxUses: Number(maxUses) || 1,
          expiresInDays: daysNum && daysNum > 0 ? Math.floor(daysNum) : null,
        }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const json = await res.json();
      if (!res.ok || !json?.code) {
        setCreateError(json?.error || "تعذر إنشاء الكود");
        return;
      }
      const created = json.code as AccessCodeItem;
      setLatestCode(created);
      setLabel("");
      setExpiresInDays("");
      setMode(created.mode);
      if (modeWarning) await fetchCodes();

      if (created.mode === "mongodb") {
        setCodes((prev) => [created, ...prev.filter(c => c.id !== created.id)]);
      } else {
        const next = [created, ...loadLocalHistory().filter((c) => c.id !== created.id)];
        saveLocalHistory(next);
        setCodes(next);
      }
    } catch {
      setCreateError("حدث خطأ أثناء الاتصال بالخادم");
    } finally {
      setCreating(false);
    }
  }

  async function handleCopy(item: AccessCodeItem) {
    try {
      await navigator.clipboard.writeText(item.code);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // fallback: ignore
    }
  }

  async function handleToggle(item: AccessCodeItem) {
    if (item.mode !== "mongodb") return;
    const res = await fetch(`/api/admin/codes/${encodeURIComponent(item.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (!res.ok) {
      const result = await res.json().catch(() => null);
      setDeleteError(result?.error || "تعذّر تعديل حالة الكود.");
    } else {
      setDeleteError("");
      setCodes((prev) => prev.map((c) => (c.id === item.id ? { ...c, isActive: !c.isActive } : c)));
    }
  }

  async function handleDelete(item: AccessCodeItem) {
    setDeleteError("");
    try {
      const res = await fetch(`/api/admin/codes/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        setDeleteError("تعذّر إلغاء الكود على الخادم. تحقّق من إعدادات التخزين وأعد المحاولة.");
        return;
      }
      if (item.mode === "stateless") {
        saveLocalHistory(loadLocalHistory().filter((c) => c.id !== item.id));
      }
      setCodes((prev) => prev.filter((c) => c.id !== item.id));
      setLatestCode((prev) => prev?.id === item.id ? null : prev);
    } catch {
      setDeleteError("لم يتأكد حذف الكود. تحقّق من الاتصال وأعد المحاولة.");
    }
  }

  if (!authChecked) {
    return (
      <div dir="rtl" lang="ar" className="min-h-screen flex items-center justify-center bg-[#FFF9F8] text-[#442730]">
        <Loader2 className="h-6 w-6 animate-spin text-[#B83F63]" />
      </div>
    );
  }

  if (!authenticated) {
    return (
      <main
        dir="rtl"
        lang="ar"
        className="min-h-screen flex items-center justify-center bg-[#FFF9F8] text-[#442730] px-4 py-10"
      >
        <div className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-[0_20px_50px_-24px_rgba(184,63,99,0.28)] border border-[#B83F63]/15 space-y-5 text-center">
          <div className="mx-auto flex flex-col items-center gap-2">
            <img src={diaryImage("bow")} alt="" width={54} height={54} />
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCEAF0] text-[#B83F63]">
              <Lock className="h-6 w-6" />
            </div>
          </div>

          <div className="space-y-1">
            <h1 className="text-xl font-bold text-[#442730]">دخول الأدمن</h1>
            <p className="text-xs text-[#80606A]">
              هذه الصفحة محمية بكلمة سر لإدارة أكواد دخول المستخدمات.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3 text-right">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#442730]">كلمة السر</span>
              <input
                type="password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
                autoComplete="current-password"
                className="w-full min-h-[46px] rounded-2xl border border-[#B83F63]/25 bg-[#FFF9F8] px-4 text-center text-sm text-[#442730] focus:border-[#B83F63] focus:outline-none focus:ring-2 focus:ring-[#B83F63]/15"
              />
            </label>

            {loginError && (
              <p className="text-xs text-[#ac2948] font-medium text-center" role="alert">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#B83F63] text-white font-semibold text-sm hover:opacity-95 disabled:opacity-60 transition"
            >
              {loggingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              دخول لوحة الأدمن
            </button>
          </form>

          <Link href="/" className="inline-block text-xs text-[#80606A] hover:text-[#B83F63]">
            العودة إلى الصفحة الرئيسية
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main dir="rtl" lang="ar" className="min-h-screen bg-[#FFF9F8] text-[#442730] px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-5 border border-[#B83F63]/12 shadow-sm">
          <div className="flex items-center gap-3">
            <img src={diaryImage("bow")} alt="" width={44} height={44} />
            <div>
              <h1 className="text-lg font-bold text-[#442730]">لوحة تحكم الأدمن</h1>
              <p className="text-xs text-[#80606A]">
                إنشاء وإدارة أكواد الدخول المعزولة لكل مستخدمة
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                fetchCodes();
                fetchTickets();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#B83F63]/20 bg-[#FFF9F8] px-3 py-2 text-xs font-semibold text-[#442730] hover:border-[#B83F63]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingCodes || loadingTickets ? "animate-spin" : ""}`} />
              تحديث
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FCEAF0] px-3 py-2 text-xs font-semibold text-[#B83F63] hover:bg-[#F4D5DF]"
            >
              <LogOut className="h-3.5 w-3.5" />
              خروج
            </button>
          </div>
        </header>

        <nav className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-1.5 border border-[#B83F63]/12 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab("codes")}
            className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-bold transition ${
              activeTab === "codes"
                ? "bg-[#B83F63] text-white"
                : "text-[#5D3C46] hover:bg-[#FCEAF0]/70"
            }`}
          >
            <KeyRound className="h-4 w-4" />
            أكواد الدخول ({codes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("support")}
            className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl text-xs font-bold transition ${
              activeTab === "support"
                ? "bg-[#B83F63] text-white"
                : "text-[#5D3C46] hover:bg-[#FCEAF0]/70"
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            رسائل الدعم
            {tickets.filter((t) => t.status === "open").length > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeTab === "support" ? "bg-white text-[#B83F63]" : "bg-[#B83F63] text-white"
                }`}
              >
                {tickets.filter((t) => t.status === "open").length}
              </span>
            )}
          </button>
        </nav>

        {activeTab === "codes" ? (
          <>

        <section
          className={`rounded-2xl p-4 text-xs leading-relaxed border flex items-start gap-2.5 ${
            mode === "mongodb" && !modeWarning
              ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
              : "bg-amber-50/80 border-amber-200 text-amber-900"
          }`}
        >
          {mode === "mongodb" && !modeWarning ? (
            <Database className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          )}
          <div>
            {modeWarning ? (
              <span role="alert" className="text-rose-700">{modeWarning}</span>
            ) : mode === "mongodb" ? (
              <>
                تُحفظ الأكواد الجديدة في MongoDB. يمكنك إيقافها مؤقتًا أو حذفها نهائيًا.
                تظهر أيضًا أكواد <code>M27</code> القديمة المحفوظة في هذا المتصفح.
              </>
            ) : (
              <>
                يُحفظ سجل أكواد <code>M27</code> في هذا المتصفح، ويحفظ الخادم عمليات الإلغاء.
                يتطلب ذلك تخزينًا دائمًا على الخادم أو إعداد MongoDB على Vercel.
              </>
            )}
            <span className="block mt-1">
              حذف الكود يُنهي جلسات الأجهزة التي تستخدمه عند الفحص التالي خلال ١٥ ثانية من الاستخدام أو عند العودة للتطبيق، ويتطلب الدخول كودًا جديدًا.
            </span>
          </div>
        </section>

        <section className="rounded-3xl bg-white p-6 border border-[#B83F63]/12 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-[#442730] flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#B83F63]" />
            إنشاء كود دخول جديد
          </h2>

          <form onSubmit={handleCreateCode} className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1 sm:col-span-1">
              <span className="text-xs font-semibold text-[#5D3C46]">اسم المستخدمة / وصف</span>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="مثال: سارة"
                maxLength={120}
                className="w-full min-h-[42px] rounded-xl border border-[#B83F63]/20 bg-[#FFF9F8] px-3 text-sm focus:border-[#B83F63] focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#5D3C46]">
                الحد الأقصى للأجهزة {mode === "stateless" ? "(يتطلب MongoDB)" : ""}
              </span>
              <input
                type="number"
                min={1}
                max={100}
                value={maxUses}
                onChange={(e) => setMaxUses(Math.max(1, Number(e.target.value) || 1))}
                disabled={mode === "stateless"}
                className="w-full min-h-[42px] rounded-xl border border-[#B83F63]/20 bg-[#FFF9F8] px-3 text-sm disabled:opacity-50 focus:border-[#B83F63] focus:outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-[#5D3C46]">الصلاحية بالأيام (اختياري)</span>
              <input
                type="number"
                min={1}
                max={3650}
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(e.target.value)}
                placeholder="فارغ = دائم"
                className="w-full min-h-[42px] rounded-xl border border-[#B83F63]/20 bg-[#FFF9F8] px-3 text-sm focus:border-[#B83F63] focus:outline-none"
              />
            </label>

            <div className="sm:col-span-3 flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={creating || loadingCodes}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-[#B83F63] px-5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 transition"
              >
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                إنشاء كود دخول
              </button>
              {createError && createError !== modeWarning && <span role="alert" className="text-xs text-[#ac2948]">{createError}</span>}
            </div>
          </form>

          {latestCode && (
            <div className="rounded-2xl bg-[#FCEAF0] border border-[#B83F63]/25 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-[#B83F63]">
                  تم إنشاء كود لـ «{latestCode.label}»:
                </p>
                <p dir="ltr" className="font-mono text-base font-bold tracking-wider text-[#442730]">
                  {latestCode.code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(latestCode)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#B83F63] border border-[#B83F63]/20 hover:bg-[#FFF9F8]"
              >
                {copiedId === latestCode.id ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedId === latestCode.id ? "تم النسخ" : "نسخ الكود"}
              </button>
            </div>
          )}
        </section>

        <section className="rounded-3xl bg-white p-6 border border-[#B83F63]/12 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#442730]">
              الأكواد المُنشأة ({codes.length})
            </h2>
          </div>

          {deleteError && <p role="alert" className="text-xs text-rose-700">{deleteError}</p>}
          {codes.length === 0 ? (
            <p className="text-xs text-[#80606A] py-4 text-center">
              {modeWarning ? "تعذّر تحميل القائمة. اضغط على تحديث بعد معالجة الخطأ." : "لم يتم إنشاء أي أكواد بعد. أنشئ أول كود بالأعلى."}
            </p>
          ) : (
            <div className="space-y-2.5">
              {codes.map((item) => {
                const expired = Boolean(item.expiresAt && new Date(item.expiresAt).getTime() < Date.now());
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#FFF9F8] border border-[#B83F63]/12 p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#442730]">{item.label}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            expired
                              ? "bg-amber-100 text-amber-800"
                              : item.isActive
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {expired ? "منتهي" : item.isActive ? "فعال" : "موقوف"}
                        </span>
                      </div>
                      <p dir="ltr" className="font-mono text-xs text-[#5D3C46] break-all">
                        {item.code}
                      </p>
                      <p className="text-[11px] text-[#80606A]">
                        الانتهاء: {formatDate(item.expiresAt)}
                        {item.mode === "mongodb" && ` • الأجهزة: ${item.usesCount}/${item.maxUses}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopy(item)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#B83F63]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#442730] hover:border-[#B83F63]"
                        title="نسخ الكود"
                      >
                        {copiedId === item.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        نسخ
                      </button>

                      {item.mode === "mongodb" && (
                        <button
                          type="button"
                          onClick={() => handleToggle(item)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#B83F63]/20 bg-white px-2.5 py-1.5 text-xs font-medium text-[#442730] hover:border-[#B83F63]"
                          title={item.isActive ? "إيقاف الكود" : "تفعيل الكود"}
                        >
                          <Power className="h-3.5 w-3.5" />
                          {item.isActive ? "إيقاف" : "تفعيل"}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white p-1.5 text-rose-700 hover:bg-rose-50"
                        title="حذف الكود نهائيًا وتسجيل الخروج من جميع الأجهزة المرتبطة به"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
          </>
        ) : (
          <div className="space-y-4">
            <section
              className={`rounded-2xl p-4 text-xs leading-relaxed border flex items-start gap-2.5 ${
                supportMode === "mongodb"
                  ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                  : "bg-amber-50/80 border-amber-200 text-amber-900"
              }`}
            >
              {supportMode === "mongodb" ? (
                <Database className="h-4 w-4 shrink-0 mt-0.5 text-emerald-700" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
              )}
              <div>
                {supportMode === "mongodb" ? (
                  <>
                    <strong>صندوق الدعم متصل بـ MongoDB:</strong> جميع الرسائل المرسلة من صفحة «المساعدة والدعم»
                    داخل التطبيق تصل هنا مباشرةً ويمكنك متابعة حالتها أو حذفها.
                  </>
                ) : (
                  <>
                    <strong>صندوق الدعم غير متصل.</strong> تحقّق من إعداد <code>MONGODB_URI</code> في Vercel.
                    {supportError && <span className="block mt-1 opacity-80">ملاحظة تقنية: {supportError}</span>}
                  </>
                )}
              </div>
            </section>

            <section className="rounded-3xl bg-white p-6 border border-[#B83F63]/12 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#442730] flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-[#B83F63]" />
                  رسائل الدعم الواردة ({tickets.length})
                </h2>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  {(["all", "open", "in_progress", "resolved", "closed"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setTicketFilter(st)}
                      className={`rounded-full px-2.5 py-1 font-semibold transition ${
                        ticketFilter === st
                          ? "bg-[#B83F63] text-white"
                          : "bg-[#FCEAF0]/70 text-[#5D3C46] hover:bg-[#FCEAF0]"
                      }`}
                    >
                      {st === "all" ? "الكل" : TICKET_STATUS_LABELS[st]}
                    </button>
                  ))}
                </div>
              </div>

              {loadingTickets ? (
                <div className="py-8 flex justify-center">
                  <Loader2 className="h-5 w-5 animate-spin text-[#B83F63]" />
                </div>
              ) : tickets.filter((t) => ticketFilter === "all" || t.status === ticketFilter).length === 0 ? (
                <p className="text-xs text-[#80606A] py-6 text-center">
                  لا توجد رسائل دعم في هذا القسم حاليًا.
                </p>
              ) : (
                <div className="space-y-3">
                  {tickets
                    .filter((t) => ticketFilter === "all" || t.status === ticketFilter)
                    .map((ticket) => (
                      <article
                        key={ticket.id}
                        className="rounded-2xl bg-[#FFF9F8] border border-[#B83F63]/12 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-bold text-[#442730]">{ticket.subject}</h3>
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${TICKET_STATUS_COLORS[ticket.status]}`}>
                                {TICKET_STATUS_LABELS[ticket.status]}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#80606A] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span>المرسِلة: {ticket.senderLabel || "غير معروفة"}</span>
                              <span>•</span>
                              <span>{formatDate(ticket.createdAt)}</span>
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <select
                              value={ticket.status}
                              onChange={(e) =>
                                handleTicketStatus(ticket.id, e.target.value as SupportTicketItem["status"])
                              }
                              aria-label="حالة الرسالة"
                              className="rounded-xl border border-[#B83F63]/20 bg-white px-2 py-1 text-[11px] font-semibold text-[#442730] focus:border-[#B83F63] focus:outline-none"
                            >
                              <option value="open">مفتوحة</option>
                              <option value="in_progress">قيد المتابعة</option>
                              <option value="resolved">تم الحل</option>
                              <option value="closed">مغلقة</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => handleDeleteTicket(ticket.id)}
                              className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white p-1.5 text-rose-700 hover:bg-rose-50"
                              title="حذف الرسالة"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs leading-relaxed text-[#442730] whitespace-pre-wrap bg-white rounded-xl p-3 border border-[#B83F63]/10">
                          {ticket.message}
                        </p>

                        {ticket.email && (
                          <a
                            href={`mailto:${ticket.email}?subject=${encodeURIComponent("رد على: " + ticket.subject)}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B83F63] hover:underline"
                          >
                            <Mail className="h-3.5 w-3.5" />
                            الرد عبر البريد: <span dir="ltr">{ticket.email}</span>
                          </a>
                        )}
                      </article>
                    ))}
                </div>
              )}
            </section>
          </div>
        )}

        <section className="rounded-3xl bg-white p-6 border border-[#B83F63]/12 shadow-sm space-y-3">
          <h2 className="text-sm font-bold text-[#442730]">حالة التكاملات</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            {Object.entries(health?.integrations || {}).map(([k, ok]) => (
              <div key={k} className="rounded-xl bg-[#FFF9F8] p-3 text-center border border-[#B83F63]/10">
                <p className="font-semibold truncate">{k}</p>
                <span
                  className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    ok ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {ok ? "متصل" : "غير مُعد"}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-[#80606A]">
            لضمان أمان أكبر على الإنتاج، يمكنك تعيين متغير البيئة <code>ADMIN_PASSWORD</code> و<code>ACCESS_CODE_SECRET</code> في Vercel لتغيير كلمة السر أو سر التوقيع دون تعديل الكود.
          </p>
        </section>
      </div>
    </main>
  );
}
