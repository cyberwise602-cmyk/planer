import { NextResponse } from "next/server";
import { requireAccessSession } from "@/lib/server/access-session";
import { cloudAuth } from "@/lib/server/cloud-auth";
import { cloudConfigured, mailConfigured } from "@/lib/server/cloud-config";

export const runtime = "nodejs";

async function handler(request: Request) {
  const { session, response } = await requireAccessSession();
  if (response) return response;
  if (!cloudConfigured() || (!mailConfigured() && new URL(request.url).pathname.endsWith("/request-password-reset"))) {
    return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  }
  try {
    const auth = await cloudAuth(session.codeId);
    return await auth.handler(request);
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}

export { handler as GET, handler as POST };
