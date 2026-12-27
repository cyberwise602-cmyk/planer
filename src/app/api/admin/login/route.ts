import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setAdminSessionCookie, verifyAdminPassword } from "@/lib/server/auth";

export const runtime = "nodejs";

const loginSchema = z.object({
  password: z.string().min(1).max(200),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "أدخل كلمة السر" }, { status: 400 });
  }

  if (!verifyAdminPassword(parsed.data.password)) {
    // Small delay to slow down automated guessing
    await new Promise((resolve) => setTimeout(resolve, 600));
    return NextResponse.json({ error: "كلمة السر غير صحيحة" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  setAdminSessionCookie(res);
  return res;
}
