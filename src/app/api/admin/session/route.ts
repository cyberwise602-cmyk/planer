import { NextResponse } from "next/server";
import { getAdminSession, isSupabaseAdminConfigured } from "@/lib/server/auth";

export const runtime = "nodejs";

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    supabaseConfigured: isSupabaseAdminConfigured(),
  });
}
