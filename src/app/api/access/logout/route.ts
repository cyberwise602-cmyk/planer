import { NextResponse } from "next/server";
import { clearAccessSessionCookie } from "@/lib/server/auth";

export const runtime = "nodejs";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  clearAccessSessionCookie(res);
  return res;
}
