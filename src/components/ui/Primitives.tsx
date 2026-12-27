"use client";
import {useLabel} from "@/i18n/labels";

import React from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { chapterScenes, chapterStickers, emptyStickers, Keepsake, Sticker } from "./DiaryArt";
import { EditorialEmptyIllustration } from "@/components/ui/EditorialArt";

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("planner-card p-4", className)} {...props}>
      {children}
    </div>
  );
}

/**
 * Native iOS-style grouped inset container for settings & clean lists
 */
export function ListGroup({
  title,
  footer,
  className,
  children,
}: {
  title?: string;
  footer?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("space-y-1.5", className)}>
      {title ? (
        <h3 className="text-sm font-bold text-primary">
          {title}
        </h3>
      ) : null}
      <div className="inset-group">{children}</div>
      {footer ? <p className="px-2 text-[11px] text-muted leading-relaxed">{footer}</p> : null}
    </section>
  );
}

export function ListRow({
  icon,
  title,
  subtitle,
  value,
  href,
  onClick,
  trailing,
  showChevron,
  danger,
}: {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  value?: string;
  href?: string;
  onClick?: () => void;
  trailing?: React.ReactNode;
  showChevron?: boolean;
  danger?: boolean;
}) {
  const inner = (
    <div className="flex min-h-[52px] w-full items-center gap-3 px-3.5 py-2.5 text-start transition-colors hover:bg-surface-alt/50 active:bg-surface-alt/80">
      {icon ? (
        <span
          className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", danger ? "bg-danger/10 text-danger" : "bg-surface-alt text-primary")}
        >
          {icon}
        </span>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className={cn("text-[14px] font-medium truncate", danger ? "text-danger" : "text-ink")}>
          {title}
        </p>
        {subtitle ? <p className="text-[11px] text-muted truncate">{subtitle}</p> : null}
      </div>
      {value ? <span className="text-xs text-muted shrink-0 max-w-[120px] truncate">{value}</span> : null}
      {trailing}
      {showChevron ? (
        <ChevronLeft className="h-4 w-4 shrink-0 text-muted/60 ltr:rotate-180" />
      ) : null}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {inner}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="block w-full cursor-pointer">
        {inner}
      </button>
    );
  }
  return inner;
}

export function SectionHeader({
  title,
  action,
  withDot,
}: {
  title: string;
  action?: React.ReactNode;
  withDot?: boolean;
}) {
  const tr=useLabel();
  return (
    <div className="flex items-center justify-between gap-2 pb-2 hairline-b">
      <h2 className="flex items-center gap-2 text-base font-bold text-ink">
        {withDot ? (
          <span className="h-1.5 w-1.5 rounded-full shrink-0 bg-primary" />
        ) : null}
        <span>{tr(title)}</span>
      </h2>
      {action}
    </div>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg" | "icon";
}) {
  const tr=useLabel();
  const styles = {
    primary: "bg-primary text-primary-text hover:opacity-92 active:scale-[0.98]",
    secondary: "bg-surface-alt text-ink hover:bg-secondary/40 active:scale-[0.98]",
    outline: "bg-transparent text-ink border border-line hover:bg-surface-alt/60",
    ghost: "bg-transparent text-ink hover:bg-surface-alt/60",
    danger: "bg-danger text-status-text hover:opacity-90",
  };
  const sizes = {
    sm: "min-h-[36px] px-3 text-xs font-medium rounded-xl",
    md: "min-h-[44px] px-4 text-sm font-medium rounded-xl",
    lg: "min-h-[48px] px-5 text-sm font-semibold rounded-2xl",
    icon: "min-h-[40px] min-w-[40px] p-2 rounded-full",
  };
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap",
        styles[variant],
        sizes[size],
        className
      )}
      {...props}
      children={typeof props.children==="string"?tr(props.children):props.children}
    />
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full min-h-[44px] rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/65 transition-colors",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full min-h-[96px] rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/65 transition-colors resize-y leading-relaxed",
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full min-h-[44px] rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink transition-colors",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const tr=useLabel();
  return (
    <label className={cn("flex flex-col gap-1.5 text-sm", className)}>
      <span className="text-xs font-medium text-muted">{tr(label)}</span>
      {children}
      {hint ? <span className="text-[11px] text-muted">{hint}</span> : null}
    </label>
  );
}

export function Badge({
  children,
  className,
  tone = "neutral",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "neutral" | "primary" | "accent" | "warning" | "danger" | "success";
}) {
  const tones = {
    neutral: "bg-surface-alt text-muted",
    primary: "bg-primary/12 text-primary",
    accent: "bg-accent/18 text-ink",
    warning: "bg-warning/12 text-warning",
    danger: "bg-danger/12 text-danger",
    success: "bg-success/12 text-success",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  color,
  className,
  label,
}: {
  value: number;
  color?: string;
  className?: string;
  label?: string;
}) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-ink/8", className)}
      role="progressbar"
      aria-valuenow={safe}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{
          width: `${safe}%`,
          backgroundColor: color || "var(--primary)",
        }}
      />
    </div>
  );
}

export function EmptyState({
  variant = "leaf",
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  variant?: "leaf" | "notebook" | "compass" | "crescent" | "jar";
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  const route = usePathname().slice(1);
  const page = route.split("/")[0];
  const motif = ["notes","learning","library","reviews","future-letters","tasks","memories"].includes(page) ? "notebook"
    : ["search","projects","analytics","goals"].includes(page) ? "compass"
    : ["spiritual","notifications"].includes(page) ? "crescent" : variant;
  return (
    <div className="interlude">
      {emptyStickers[route] ? <Sticker name={emptyStickers[route]} className="size-20"/> :
        <EditorialEmptyIllustration variant={motif} />}
      <div>
        <p className="font-editorial text-lg font-bold text-ink">{title}</p>
        {description && <p className="text-[13px] text-muted leading-relaxed">{description}</p>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

export { BottomSheet } from "./BottomSheet";

/**
 * Compact Editorial Header — never wastes mobile screen height.
 */
export function PageHeader({
  title,
  subtitle,
  action,
  backHref,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  backHref?: string;
}) {
  const tr=useLabel();
  const route = usePathname().slice(1);
  const sticker = chapterStickers[route];
  const scene = chapterScenes[route];
  return (
    <header className="chapter">
      {backHref && (
        <Link href={backHref} className="chapter-back">
          <ChevronLeft size={16} className="rtl:rotate-180" /> {tr("رجوع")}
        </Link>
      )}
      <div className="chapter-main">
        <div className="chapter-copy">
          <h1>
            {!scene && sticker && <Sticker name={sticker} />}
            <span>{tr(title)}</span>
          </h1>
          {subtitle && <p>{tr(subtitle)}</p>}
        </div>
        {scene && <Keepsake scene={scene} sticker={sticker} />}
        {action && <div className="chapter-tools">{action}</div>}
      </div>
    </header>
  );
}

/**
 * Editorial Underline Tabs — clean stationery feel instead of excessive pill spam.
 */
export function Tabs({
  items,
  active,
  onChange,
  className,
}: {
  items: { key: string; label: string }[];
  active: string;
  onChange: (key: string) => void;
  className?: string;
}) {
  const tr=useLabel();
  const underlineId = React.useId();
  return (
    <div
      className={cn(
        "flex gap-4 overflow-x-auto no-scrollbar hairline-b -mx-0.5 px-0.5",
        className
      )}
      role="tablist"
    >
      {items.map((item) => {
        const isActive = item.key === active;
        return (
          <button
            key={item.key}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(item.key)}
            className={cn(
              "relative min-h-[40px] shrink-0 pb-2 text-[13px] transition-colors cursor-pointer whitespace-nowrap",
              isActive
                ? "text-ink font-semibold"
                : "text-muted font-normal hover:text-ink"
            )}
          >
            {tr(item.label)}
            {isActive ? (
              <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-primary transition-all duration-200" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
