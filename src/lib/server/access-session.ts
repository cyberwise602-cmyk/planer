import { NextResponse } from "next/server";
import { clearAccessSessionCookie, getAccessSession } from "./auth";
import { isAccessCodeStillActive } from "./access-codes";

export async function requireAccessSession() {
  const session = await getAccessSession();
  const headers = { "Cache-Control": "private, no-store" };
  if (!session) {
    return { response: NextResponse.json({ active: false }, { status: 401, headers }) };
  }

  try {
    if (await isAccessCodeStillActive(session.codeId, session.mode)) return { session };
  } catch {
    // Keep the cookie for a retry, but never authorize from a failed lookup.
    return { response: NextResponse.json({ error: "unavailable" }, { status: 503, headers }) };
  }

  const response = NextResponse.json({ active: false, revoked: true }, { status: 403, headers });
  clearAccessSessionCookie(response);
  return { response };
}
