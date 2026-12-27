"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { planningDate } from "@/lib/domain/planner";
import { toISODate } from "@/lib/domain/dates";

const DateContext = React.createContext<[string, (date: string) => void]>(["", () => {}]);
export const usePlanDate = () => React.useContext(DateContext);

export function PlanDateProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useApp();
  const path = usePathname();
  const read = React.useCallback(() => {
    const search = new URLSearchParams(window.location.search);
    const m = Number(search.get("month"));
    const date =
      search.get("date") ||
      (m >= 1 && m <= 12 ? profile.activeYear + "-" + String(m).padStart(2, "0") + "-01" : "");
    return planningDate(profile.activeYear, toISODate(new Date(), profile.timezone), date);
  }, [profile.activeYear, profile.timezone]);
  const [date, set] = React.useState(read);
  React.useLayoutEffect(() => {
    const refresh = () => set(read());
    refresh();
    window.addEventListener("popstate", refresh);
    return () => window.removeEventListener("popstate", refresh);
  }, [path, read]);
  function change(value: string) {
    if (!value) return;
    set(value);
    window.history.replaceState(window.history.state, "", path + "?date=" + value);
  }
  return <DateContext.Provider value={[date, change]}>{children}</DateContext.Provider>;
}
