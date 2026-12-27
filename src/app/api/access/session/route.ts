import { NextResponse } from "next/server";
import { clearAccessSessionCookie, getAccessSession } from "@/lib/server/auth";
import { isAccessCodeStillActive } from "@/lib/server/access-codes";

export const runtime = "nodejs";

export async function GET() {
  const session = await getAccessSession();
  if (!session) {
    return NextResponse.json({ active: false }, { status: 401 });
  }

  const stillActive = await isAccessCodeStillActive(session.codeId, session.mode);
  if (!stillActive) {
    const res = NextResponse.json({ active: false, revoked: true }, { status: 403 });
    clearAccessSessionCookie(res);
    return res;
  }

  return NextResponse.json({
    active: true,
    userId: session.userId,
    codeId: session.codeId,
    label: session.label,
    mode: session.mode,
  });
}
