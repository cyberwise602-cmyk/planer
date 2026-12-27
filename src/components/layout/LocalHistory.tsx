"use client";
import React, { useEffect, useState } from "react";
import { idbGet, idbSet } from "@/lib/db/indexeddb";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/Primitives";
import { LocalDataConfirmation } from "./LocalDataConfirmation";
import { toISODate } from "@/lib/domain/dates";

export function AutoBackup() {
  const { data, preferences, profile, hydrated, exportAllDataJSON, notify } = useApp();
  useEffect(() => {
    if (!hydrated || !preferences.localBackup) return;
    const date = toISODate(new Date(), profile.timezone);
    const key = "history-" + profile.id;
    const timer = setTimeout(async () => {
      try {
        const list = (await idbGet<string[]>(key)) ?? [];
        if (list.includes(date)) return;
        const next = [date, ...list].slice(0, 3);
        const json = exportAllDataJSON({
          health: true,
          cycle: true,
          finance: true,
          spiritual: true,
          journal: true,
        });
        await idbSet(key + "-" + date, json);
        await idbSet(key, next);
        for (const old of list.slice(2)) await idbSet(key + "-" + old, null);
        window.dispatchEvent(new Event("planner-backup"));
      } catch {
        notify("تعذّر حفظ النسخة المحلية. تحقّقي من المساحة.", "warning");
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [profile, data, preferences, hydrated, exportAllDataJSON, notify]);
  return null;
}

export function LocalHistory() {
  const { profile, preferences, updatePreferences } = useApp();
  const [dates, set] = useState<string[]>([]);
  const [file, restore] = useState<File>();
  const key = "history-" + profile.id;
  useEffect(() => {
    function load() {
      idbGet<string[]>(key).then((v) => set(v ?? []));
    }
    load();
    window.addEventListener("planner-backup", load);
    return () => window.removeEventListener("planner-backup", load);
  }, [key]);
  return (
    <section className="folio-card space-y-3">
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={!!preferences.localBackup}
          onChange={(e) => updatePreferences({ localBackup: e.target.checked })}
        />
        نسخة احتياطية محلية يومية
      </label>
      <p className="text-xs text-muted">
        تُحفظ آخر 3 نسخ عند استخدام التطبيق على هذا الجهاز، وتشمل اليوميات والصحّة والدورة. مسح بيانات الجهاز
        يزيلها. احتفظي أيضًا بنسخة خارجية.
      </p>
      {dates.map((d) => (
        <div className="spread" key={d}>
          <bdi>{d}</bdi>
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              const json = await idbGet<string>(key + "-" + d);
              if (json) restore(new File([json], "MY-" + d + ".json"));
            }}
          >
            استعادة
          </Button>
        </div>
      ))}
      {file && <LocalDataConfirmation action="restore" file={file} onClose={() => restore(undefined)} />}
    </section>
  );
}
