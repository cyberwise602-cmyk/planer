import { z } from "zod";
import { getSupabaseAdminClient, isSupabaseAdminConfigured, type AccessSession } from "./auth";

export function pushConfigured() {
  return Boolean(isSupabaseAdminConfigured() && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
    process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT && process.env.CRON_SECRET);
}

// Only permit delivery to known browser push services.
export function isPushEndpoint(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      ["fcm.googleapis.com", "updates.push.services.mozilla.com", "push.apple.com",
        "notify.windows.com"].some(host => url.hostname === host || url.hostname.endsWith("." + host));
  } catch { return false; }
}

export const scheduleSchema = z.object({
  subscription: z.object({
    endpoint: z.string().max(4096).refine(isPushEndpoint),
    keys: z.object({
      auth: z.string().regex(/^[\w-]{22}$/),
      p256dh: z.string().regex(/^[\w-]{87}$/),
    }),
  }),
  slots: z.array(z.object({ at: z.number().int().positive(), sound: z.boolean() })).max(4096),
});

export type PushSlot = z.infer<typeof scheduleSchema>["slots"][number];

export function upcomingSlots(slots: PushSlot[], now: number, expires: number) {
  const unique = new Map<number, boolean>();
  for (const slot of slots) {
    const at = Math.ceil(slot.at / 60000) * 60000;
    if (at <= now || at > expires) continue;
    unique.set(at, !!unique.get(at) || slot.sound);
  }
  return [...unique].sort(([a], [b]) => a - b).map(([at, sound]) => ({ at, sound }));
}

export async function removePush(session: AccessSession) {
  const db = getSupabaseAdminClient();
  if (!db) return;
  const { error } = await db.from("reminder_push").delete()
    .eq("code_id", session.codeId).eq("device_id", session.deviceId);
  if (error) throw error;
}
