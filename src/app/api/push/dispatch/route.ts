import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { sendNotification } from "web-push";
import { isAccessCodeStillActive } from "@/lib/server/access-codes";
import { deliveries, isPushEndpoint, pushConfigured, type Delivery } from "@/lib/server/reminder-push";

export const maxDuration = 60;

// Called once a minute by a scheduler with a server-only bearer secret.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return new NextResponse(null, { status: 401 });
  if (!pushConfigured()) return new NextResponse(null, { status: 503 });
  try {
    return await dispatch();
  } catch {
    return new NextResponse(null, { status: 503 });
  }
}

async function dispatch() {
  const collection = await deliveries();
  const now = Date.now();
  await collection.deleteMany({ expires_at: { $lte: now } });
  const rows = await collection.find({ expires_at: { $gt: now }, next_at: { $lte: now } })
    .sort({ next_at: 1 }).limit(100).toArray();
  let sent = 0;
  let failed = 0;
  async function deliver(row: Delivery) {
    const revision = randomUUID();
    // Only one concurrent invocation may claim this schedule. A crashed worker's lease expires.
    const claim = await collection.updateOne({ _id: row._id, revision: row.revision },
      { $set: { revision, next_at: now + 90000 } });
    if (!claim.matchedCount) return;
    const owned = { _id: row._id, revision };
    const remove = () => collection.deleteOne(owned);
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
      await collection.updateOne(owned, { $set: { slots: future, next_at: future[0]?.at ?? null } });
    } catch (e) {
      if ([404, 410].includes((e as { statusCode?: number }).statusCode ?? 0)) await remove();
      else failed++;
    }
  }
  for (let i = 0; i < rows.length; i += 10) await Promise.all(rows.slice(i, i + 10).map(deliver));
  return NextResponse.json({ sent, failed }, { status: failed ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
