import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireAccessSession } from "@/lib/server/access-session";
import { deliveries, pushConfigured, removePush, scheduleSchema, upcomingSlots } from "@/lib/server/reminder-push";

const unavailable = () => NextResponse.json({ error: "unavailable" }, { status: 503 });

export async function GET() {
  const { response } = await requireAccessSession();
  if (response) return response;
  if (!pushConfigured()) return unavailable();
  try { await deliveries(); } catch { return unavailable(); }
  return NextResponse.json({ publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY },
    { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const { session, response } = await requireAccessSession();
  if (response) return response;
  if (!pushConfigured()) return unavailable();
  const parsed = scheduleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid_schedule" }, { status: 400 });
  const { subscription } = parsed.data;
  const now = Date.now();
  const expires = Math.min(session.exp, now + 14 * 86400000);
  const slots = upcomingSlots(parsed.data.slots, now, expires);
  try {
    const _id = createHash("sha256").update(subscription.endpoint).digest("hex");
    await (await deliveries()).replaceOne({ _id }, {
      code_id: session.codeId, mode: session.mode, device_id: session.deviceId,
      subscription, slots, next_at: slots[0]?.at ?? null, expires_at: expires, revision: randomUUID(),
    }, { upsert: true });
  } catch { return unavailable(); }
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
