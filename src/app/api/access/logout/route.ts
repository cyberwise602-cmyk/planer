import { NextResponse } from "next/server";
import { removePush, pushConfigured } from "@/lib/server/reminder-push";
import { getAccessSession, clearAccessSessionCookie } from "@/lib/server/auth";

export const runtime = "nodejs";

export async function POST() {
  const session = await getAccessSession();
  if (session && pushConfigured()) await removePush(session).catch(() => {});
  const res = NextResponse.json({ ok: true });
  clearAccessSessionCookie(res);
  return res;
}
