"use client";
import {DeviceDiary} from "./DeviceDiary";
import { AutoBackup } from "./LocalHistory";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { diaryImage, Sticker, type StickerName } from "@/components/ui/DiaryArt";
import { Bell, CheckCircle2, CircleAlert, Info, Plus, Search, TriangleAlert, WifiOff, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { AccessGate } from "@/components/layout/AccessGate";
import { FirstVisit } from "@/components/layout/FirstVisit";
import { ReminderEngine } from "@/components/layout/ReminderEngine";

const QuickAddSheet = dynamic(
  () => import("@/components/layout/QuickAddSheet").then((m) => m.QuickAddSheet),
  { ssr: false }
);
const CelebrationHost = dynamic(
  () => import("@/components/ui/CelebrationHost").then((m) => m.CelebrationHost),
  { ssr: false }
);


const toastIcons = { success: CheckCircle2, error: CircleAlert, warning: TriangleAlert, info: Info };

export function ToastHost() {
  const { toasts, dismissToast, dict } = useApp();
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);

  // A native modal makes notifications outside it invisible and inert.
  React.useLayoutEffect(() => {
    if (!toasts.length) {
      setDialog(null);
      return;
    }
    const active = document.querySelector<HTMLDialogElement>("dialog.sheet[open]");
    setDialog(active);
    const closed = () => setDialog(null);
    active?.addEventListener("close", closed);
    return () => active?.removeEventListener("close", closed);
  }, [toasts]);

  if (!toasts.length) return null;
  const stack = (
    <div className="toast-stack no-print" aria-live="polite">
      {toasts.map(t => {
        const Icon = toastIcons[t.tone ?? "success"];
        return (
          <div key={t.id} className="diary-toast" data-tone={t.tone}>
            <Icon size={20} aria-hidden />
            <span>{t.text}</span>
            {t.undoAction && (
              <button type="button" onClick={() => { t.undoAction?.(); dismissToast(t.id); }}>
                تراجع
              </button>
            )}
            <button type="button" onClick={() => dismissToast(t.id)} aria-label={dict.common.close}>
              <X size={17} />
            </button>
          </div>
        );
      })}
    </div>
  );
  return dialog ? createPortal(stack, dialog) : stack;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const { dict, isOnline, profile, openQuickAdd, quickAddOpen, data } = useApp();
  const unreadCount = data.notifications.filter((n) => !n.readAt).length;

  useEffect(() => {
    setMounted(true);
  }, []);

  const isActive = (href: string) => {
    if (href === "/more") return pathname === "/more";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const family = pathname.split("/")[1];
  if (!mounted) {
    return (
      <div
        className="app-shell-frame"
        data-page={family}
        suppressHydrationWarning
      />
    );
  }

  return (
    <AccessGate>
    <FirstVisit>
    <div className="app-shell-frame" data-page={family} suppressHydrationWarning>
      <header className="mast pt-safe no-print">
        <Link href="/dashboard" className="wordmark"><Sticker name="bow" className="size-10"/><span dir="ltr"><i>My</i> {profile.activeYear}</span>
          {!isOnline && <WifiOff size={16} aria-label={dict.common.offline}/>}
        </Link>
        <div className="flex items-center">
          <Link href="/search" aria-label={dict.common.search}><Search/></Link>
          <Link href="/notifications" aria-label="الإشعارات" className="relative"><Bell/>{unreadCount>0 && <i className="absolute top-2 end-2 size-2 rounded-full bg-primary"/>}</Link>
          <Link href="/profile" aria-label={dict.common.profile}>
            {!profile.avatarUrl && profile.fullName.trim()
              ? <span className="monogram">{profile.fullName.trim().charAt(0)}</span>
              : <img alt="" className={profile.avatarUrl ? "portrait-photo" : "portrait-photo default-photo"} src={profile.avatarUrl || diaryImage("cover")}/>}
          </Link>
        </div>
      </header>
      <main className="page" data-route={pathname.slice(1)}>
        <div key={pathname} className="turn">{children}</div>
      </main>
      <nav className="binding no-print" aria-label="التنقل">
        <TabLink href="/dashboard" label={profile.preferredLanguage === "ar" ? "اليوم" : dict.nav.home} active={isActive("/dashboard")} art="happy" />
        <TabLink href="/calendar" label={dict.nav.calendar} active={isActive("/calendar")} art="calendar" />
        <button type="button" onClick={() => openQuickAdd()} aria-label={dict.nav.add} aria-haspopup="dialog" aria-expanded={quickAddOpen}>
          <Sticker name="bow" />
          <Plus size={28} strokeWidth={2.6} aria-hidden />
        </button>
        <TabLink href="/goals" label={dict.nav.goals} active={isActive("/goals")} art="target" />
        <TabLink href="/more" label={profile.preferredLanguage === "ar" ? "الأقسام" : dict.nav.more} active={isActive("/more")} art="books" />
      </nav>
      {quickAddOpen && <QuickAddSheet />}
      <ReminderEngine />
      <AutoBackup/>
      <DeviceDiary/>
      <CelebrationHost />
      <ToastHost />
    </div>
    </FirstVisit>
    </AccessGate>
  );
}

function TabLink({ href, label, active, art }: {
  href: string;
  label: string;
  active: boolean;
  art: StickerName;
}) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined}>
      <Sticker name={art} />
      {label}
    </Link>
  );
}
