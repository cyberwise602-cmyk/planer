import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/server/auth";
import { requireAccessSession } from "@/lib/server/access-session";
import { pushConfigured, removePush, scheduleSchema, upcomingSlots } from "@/lib/server/reminder-push";

const unavailable = () => NextResponse.json({ error: "unavailable" }, { status: 503 });

export async function GET() {
  const { response } = await requireAccessSession();
  if (response) return response;
  const db = getSupabaseAdminClient();
  if (!db || !pushConfigured()) return unavailable();
  const { error } = await db.from("reminder_push").select("id").limit(1);
  if (error) return unavailable();
  return NextResponse.json({ publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY },
    { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const { session, response } = await requireAccessSession();
  if (response) return response;
  const db = getSupabaseAdminClient();
  if (!db || !pushConfigured()) return unavailable();
  const parsed = scheduleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_schedule" }, { status: 400 });
  const { subscription } = parsed.data;
  const now = Date.now();
  const expires = Math.min(session.exp, now + 14 * 86400000);
  const slots = upcomingSlots(parsed.data.slots, now, expires);
  const { error } = await db.from("reminder_push").upsert({
    id: createHash("sha256").update(subscription.endpoint).digest("hex"),
    code_id: session.codeId, mode: session.mode, device_id: session.deviceId,
    subscription, slots, next_at: slots[0]?.at ?? null, expires_at: expires, revision: randomUUID(),
  });
  if (error) return unavailable();
  return NextResponse.json({ count: slots.length, expires });
}

export async function DELETE() {
  const { session, response } = await requireAccessSession();
  if (response) return response;
  try {
    await removePush(session);
    return NextResponse.json({ ok: true });
  } catch { return unavailable(); }
}
