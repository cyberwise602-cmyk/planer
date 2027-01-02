import { uid } from "@/lib/utils";
import type { AppNotification } from "@/types/models";

/**
 * Plays a gentle, short warm bell harmonic via Web Audio API (no external audio files).
 */
export function playGentleChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [528, 792]; // Soft calm fifth harmonic
    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.95);
    }
    setTimeout(() => ctx.close().catch(() => {}), 1100);
  } catch {
    // Browser autoplay policies may block sound before interaction; fail silently
  }
}

export function notificationPermission() {
  return typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported";
}

export function makeAlert(userId: string, category: string, title: string, body: string, linkPath = "/reminders"): AppNotification {
  const now = new Date().toISOString();
  return { id: uid(), userId, category, title, body, linkPath, scheduledFor: now, createdAt: now, updatedAt: now };
}

export async function showDeviceAlert(alert: AppNotification, enabled: boolean, sound: boolean, tag = alert.id) {
  if (!enabled || notificationPermission() !== "granted") return false;
  const url = alert.linkPath || "/reminders";
  const options: NotificationOptions = {
    body: alert.body, icon: "/icons/ribbon-192.png", badge: "/icons/ribbon-192.png",
    dir: "rtl", lang: "ar", data: { url }, silent: !sound, tag,
  };
  try {
    // A development session may have no registered worker, so don't wait on ready.
    const worker = await navigator.serviceWorker?.getRegistration();
    if (worker?.active && worker.showNotification) {
      await worker.showNotification(alert.title, options);
      return true;
    }
  } catch {
    // A desktop browser may still support direct notifications.
  }
  try {
    const notification = new Notification(alert.title, options);
    notification.onclick = () => {
      notification.close();
      window.focus();
      if (new URL(url, location.href).origin === location.origin) location.assign(url);
    };
    return true;
  } catch {
    return false;
  }
}

export function devicePreview(alert: AppNotification, hide?: boolean) {
  return hide ? { ...alert, title: "MY 2027", body: "لديكِ تذكير جديد.", linkPath: "/notifications" } : alert;
}

// Preview and scheduled playback share one player. A scheduled call takes priority.
let player: HTMLAudioElement | undefined;
let previewing = false;

export function stopAdhan(previewOnly = false) {
  if (previewOnly && !previewing) return;
  if (!previewOnly) window.My2027Android?.stopAdhan();
  player?.pause();
  player = undefined;
  previewing = false;
}

export async function playAdhan(preview = false) {
  if (preview && (window.My2027Android?.adhanPlaying() || (player && !previewing))) return;
  stopAdhan(true);
  const audio = new Audio("/audio/adhan.mp3");
  player = audio;
  previewing = preview;
  audio.onended = () => { if (player === audio) stopAdhan(preview); };
  try {
    await audio.play();
  } catch (error) {
    if (player !== audio) return;
    player = undefined;
    previewing = false;
    throw error;
  }
}
