import type { ReactNode } from "react";
import type { ActiveAccessUser } from "../src/lib/access/client";

// Only bundled by Vite in the network-free APK. One local diary per Android user.
const owner: ActiveAccessUser = {
  userId: "android", codeId: "android", label: "مستخدمة", mode: "stateless", activatedAt: "",
};
export const ACTIVE_USER_CHANGE_EVENT = "offline-owner";
export function getCachedActiveUser() { return owner; }
export function clearCachedActiveUser() {}
export function AccessGate({ children }: { children: ReactNode }) { return children; }
