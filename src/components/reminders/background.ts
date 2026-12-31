"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { TimelineEntry } from "@/lib/domain/reminder-timeline";
import { getCachedActiveUser } from "@/lib/access/client";

const key = "my2027_background_owner";
type State = "off" | "syncing" | "ready" | "error";
let state: State = "off";
const listeners = new Set<() => void>();
function publish(value: State) {
  state = value;
  listeners.forEach(fn => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
function optedIn() {
  try { return localStorage.getItem(key) === getCachedActiveUser()?.codeId; }
  catch { return false; }
}

export function usePushStatus() {
  return useSyncExternalStore(subscribe, () => state, () => "off" as State);
}

export async function enablePush(publicKey: string) {
  const worker = await navigator.serviceWorker.getRegistration();
  if (!worker?.active || !worker.pushManager) throw new Error("Worker unavailable");
  const owner = getCachedActiveUser()?.codeId;
  if (!owner) throw new Error("Missing session");
  const existing = await worker.pushManager.getSubscription();
  if (!existing) await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
  localStorage.setItem(key, owner);
  publish("syncing");
}

let uploads = Promise.resolve();
export async function disablePush() {
  localStorage.removeItem(key);
  publish("off");
  await uploads;
  const worker = await navigator.serviceWorker?.getRegistration();
  const sub = await worker?.pushManager?.getSubscription();
  await sub?.unsubscribe();
  const res = await fetch("/api/push", { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to clear schedule");
}

export function useBackgroundSchedule(timeline: TimelineEntry[], enabled: boolean) {
  const status = usePushStatus();
  const syncing = status !== "off";
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!optedIn()) { publish("off"); return; }
    if (!enabled || Notification.permission !== "granted") {
      void disablePush().catch(() => publish("error"));
      return;
    }
    publish("syncing");
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !syncing || !optedIn()) return;
    let cancelled = false;
    const refresh = () => setRetry(n => n + 1);
    const timer = window.setTimeout(() => {
      uploads = uploads.then(async () => {
        if (cancelled || !optedIn()) return;
        const worker = await navigator.serviceWorker.getRegistration();
        const subscription = await worker?.pushManager.getSubscription();
        if (!subscription) throw new Error("No subscription");
        const now = Date.now();
        const slots = timeline.filter(m => m.at > now).map(m => ({ at: m.at, sound: m.reminder.soundEnabled }));
        if (cancelled || !optedIn()) return;
        const result = await fetch("/api/push", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription, slots }), signal: AbortSignal.timeout(15000),
        });
        if (!result.ok) throw new Error("Schedule unavailable");
        if (!cancelled && optedIn()) publish("ready");
      }).catch(() => { if (!cancelled && optedIn()) publish("error"); });
    }, 250);
    window.addEventListener("online", refresh);
    const retryTimer = window.setInterval(() => { if (state === "error") refresh(); }, 60000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearInterval(retryTimer);
      window.removeEventListener("online", refresh);
    };
  }, [enabled, syncing, retry, timeline]);

  return status === "ready" && optedIn();
}
