"use client";
import {useLabel} from "@/i18n/labels";
import { PlanDateProvider, usePlanDate } from "@/components/planner/PlanDate";

import Link from "next/link";
import { usePathname } from "next/navigation";

const periods = [
  ["daily", "يومي"], ["weekly", "أسبوعي"], ["monthly", "شهري"],
  ["quarterly", "ربع سنوي"], ["yearly", "سنوي"],
];

export default function PlannerLayout({ children }: { children: React.ReactNode }) {
  return <PlanDateProvider><PlannerTabs />{children}</PlanDateProvider>;
}

function PlannerTabs() {
  const tr=useLabel();
  const [date] = usePlanDate();
  const pathname = usePathname();
  return (
    <>
      <nav className="planner-tabs no-print" aria-label="فترة التخطيط">
        {periods.map(([period, label]) => {
          const href = `/planner/${period}`;
          return <Link key={period} href={href + "?date=" + date} aria-current={href === pathname ? "page" : undefined}>{tr(label)}</Link>;
        })}
      </nav>
    </>
  );
}
