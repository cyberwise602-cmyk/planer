import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { sendNotification, type PushSubscription } from "web-push";
import { getSupabaseAdminClient } from "@/lib/server/auth";
import { isAccessCodeStillActive } from "@/lib/server/access-codes";
import { isPushEndpoint, pushConfigured, type PushSlot } from "@/lib/server/reminder-push";

export const maxDuration = 60;

interface Delivery {
  id: string;
  revision: string;
  code_id: string;
  mode: "supabase" | "stateless";
  slots: PushSlot[];
  subscription: PushSubscription;
}

// Called once a minute by a scheduler with a server-only bearer secret.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return new NextResponse(null, { status: 401 });
  const db = getSupabaseAdminClient();
  if (!db || !pushConfigured()) return new NextResponse(null, { status: 503 });
  const now = Date.now();
  await db.from("reminder_push").delete().lte("expires_at", now);
  const { data, error } = await db.from("reminder_push").select("*")
    .gt("expires_at", now).lte("next_at", now).order("next_at").limit(100);
  if (error) return new NextResponse(null, { status: 503 });
  const rows = data as Delivery[];
  let sent = 0;
  let failed = 0;
  async function deliver(row: Delivery) {
    const revision = randomUUID();
    // Only one concurrent invocation may claim this schedule. A crashed worker's lease expires.
    const claim = await db!.from("reminder_push").update({ revision, next_at: now + 90000 })
      .eq("id", row.id).eq("revision", row.revision).select("id").maybeSingle();
    if (claim.error) { failed++; return; }
    if (!claim.data) return;
    const remove = () => db!.from("reminder_push").delete().eq("id", row.id).eq("revision", revision);
    try {
      if (!isPushEndpoint(row.subscription.endpoint) || !await isAccessCodeStillActive(row.code_id, row.mode)) {
        await remove();
        return;
      }
      const due = row.slots.filter(s => s.at <= now && now - s.at < 300000);
      const future = row.slots.filter(s => s.at > now);
      if (due.length) {
        const at = due[due.length - 1].at;
        await sendNotification(row.subscription, JSON.stringify({
          title: "MY 2027", body: "حان موعد تذكيركِ. افتحي المفكّرة للاطّلاع عليه.",
          url: "/notifications", tag: "my2027-" + at, silent: !due.some(s => s.sound),
        }), {
          TTL: 300, timeout: 4000, urgency: "high",
          vapidDetails: {
            publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
            privateKey: process.env.VAPID_PRIVATE_KEY!, subject: process.env.VAPID_SUBJECT!,
          },
        });
        sent++;
      }
      const saved = await db!.from("reminder_push").update({ slots: future, next_at: future[0]?.at ?? null })
        .eq("id", row.id).eq("revision", revision);
      if (saved.error) failed++;
    } catch (e) {
      if ([404, 410].includes((e as { statusCode?: number }).statusCode ?? 0)) await remove();
      else failed++;
    }
  }
  for (let i = 0; i < rows.length; i += 10) await Promise.all(rows.slice(i, i + 10).map(deliver));
  return NextResponse.json({ sent, failed }, { status: failed ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
