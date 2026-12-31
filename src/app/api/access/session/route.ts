import { NextResponse } from "next/server";
import { requireAccessSession } from "@/lib/server/access-session";

export const runtime = "nodejs";

export async function GET() {
  const { session, response } = await requireAccessSession();
  if (response) return response;
  return NextResponse.json({
    active: true,
    userId: session.userId,
    codeId: session.codeId,
    label: session.label,
    mode: session.mode,
  }, { headers: { "Cache-Control": "private, no-store" } });
}
