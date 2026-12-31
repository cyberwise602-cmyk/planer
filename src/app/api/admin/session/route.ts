import { NextResponse } from "next/server";
import { mongoConfigured } from "@/lib/server/mongodb";
import { getAdminSession } from "@/lib/server/auth";

export const runtime = "nodejs";

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    mongoConfigured: mongoConfigured(),
  });
}
