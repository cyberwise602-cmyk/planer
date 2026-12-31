"use client";

export const ACTIVE_USER_STORAGE_KEY = "my2027_active_user_v1";
export const DEVICE_ID_STORAGE_KEY = "my2027_device_id_v1";
export const ACTIVE_USER_CHANGE_EVENT = "my2027:active-user-changed";

export interface ActiveAccessUser {
  userId: string;
  codeId: string;
  label: string;
  mode: "supabase" | "stateless";
  activatedAt: string;
}

export function isStandaloneDisplayMode(): boolean {
  if (typeof window === "undefined") return false;
  if (window.My2027Android) return true;
  if ((navigator as Navigator & { standalone?: boolean }).standalone === true) return true;
  const queries = [
    "(display-mode: standalone)",
    "(display-mode: fullscreen)",
    "(display-mode: minimal-ui)",
  ];
  return queries.some((q) => {
    try {
      return window.matchMedia(q).matches;
    } catch {
      return false;
    }
  });
}

export function getCachedActiveUser(): ActiveAccessUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveAccessUser;
    if (!parsed?.userId || !parsed?.codeId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setCachedActiveUser(user: ActiveAccessUser): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACTIVE_USER_STORAGE_KEY, JSON.stringify(user));
    window.dispatchEvent(new CustomEvent(ACTIVE_USER_CHANGE_EVENT, { detail: user }));
  } catch {
    // ignore quota errors
  }
}

export function clearCachedActiveUser(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
  } catch {
    // Still lock the current window when storage is unavailable.
  }
  window.dispatchEvent(new CustomEvent(ACTIVE_USER_CHANGE_EVENT, { detail: null }));
}

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server";
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return "ephemeral-device";
  }
}
