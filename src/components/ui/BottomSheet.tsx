"use client";
import {useLabel} from "@/i18n/labels";

import React from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { cn } from "@/lib/utils";
import { chapterStickers, Sticker, type StickerName } from "./DiaryArt";

export function BottomSheet({
  open,
  onClose,
  title,
  children,
  className,
  contentClassName,
  sticker,
  onBack,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  sticker?: StickerName;
  onBack?: () => void;
}) {
  const tr=useLabel();
  const { dict } = useApp();
  const route = usePathname().slice(1);
  const art = sticker ?? chapterStickers[route] ?? chapterStickers[route.split("/")[0]] ?? "bow";
  const ref = React.useRef<HTMLDialogElement>(null);
  const start = React.useRef<number | null>(null);
  React.useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    // Mobile keyboards can resize the visual viewport without changing dvh.
    const viewport = window.visualViewport;
    const fitViewport = (event?: Event) => {
      if (!viewport || viewport.scale !== 1) return;
      const bottom = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      dialog.style.setProperty("--sheet-bottom", `${bottom}px`);
      dialog.style.setProperty("--sheet-available", `${viewport.height}px`);
      if (event?.type === "resize") {
        dialog.querySelector("input:focus, textarea:focus")?.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    };
    fitViewport();
    viewport?.addEventListener("resize", fitViewport);
    viewport?.addEventListener("scroll", fitViewport);
    return () => {
      viewport?.removeEventListener("resize", fitViewport);
      viewport?.removeEventListener("scroll", fitViewport);
      dialog.style.removeProperty("--sheet-bottom");
      dialog.style.removeProperty("--sheet-available");
      start.current = null;
      dialog.close();
    };
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={cn("sheet", className)}
      aria-label={tr(title)}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const { top, bottom, left, right } = event.currentTarget.getBoundingClientRect();
        if (event.clientY < top || event.clientY > bottom || event.clientX < left || event.clientX > right) onClose();
      }}
    >
      {open && <>
        <div
          className="sheet-title"
          onPointerDown={event => {
            if (!event.isPrimary || (event.target as Element).closest("button")) return;
            start.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerCancel={() => { start.current = null; }}
          onPointerUp={event => {
            if (start.current !== null && event.clientY - start.current > 54) onClose();
            start.current = null;
          }}
        >
          {onBack && (
            <button type="button" onClick={onBack} aria-label={dict.common.back} className="sheet-control">
              <ArrowRight size={19} className="ltr:rotate-180" />
            </button>
          )}
          <h2>
            <span className="sheet-art" aria-hidden="true"><Sticker name={art} /></span>
            <span>{tr(title)}</span>
          </h2>
          <button type="button" onClick={onClose} aria-label={dict.common.close} className="sheet-control">
            <X size={19} />
          </button>
        </div>
        <div className={cn("sheet-body", contentClassName ?? "sheet-padded")}>{children}</div>
      </>}
    </dialog>
  );
}
