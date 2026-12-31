import Link from "next/link";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <main className="app-shell-frame items-center justify-center px-4 py-12 text-center">
      <div className="planner-card max-w-sm w-full p-6 space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-alt text-primary">
          <WifiOff className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-ink">أنت غير متصل حاليًا</h1>
        <p className="text-sm text-muted">
          بياناتكِ المحفوظة باقية على الجهاز. اتّصلي بالإنترنت للتحقق من كود الدخول والعودة إلى المفكرة.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-text"
        >
          العودة إلى الرئيسية
        </Link>
      </div>
    </main>
  );
}
