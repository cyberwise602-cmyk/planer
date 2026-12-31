import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/server/auth";
import { createAccessCode, listAccessCodes } from "@/lib/server/access-codes";

export const runtime = "nodejs";

const createSchema = z.object({
  label: z.string().max(120).optional().default("مستخدمة جديدة"),
  maxUses: z.number().int().min(1).max(100).optional().default(1),
  expiresInDays: z.number().int().min(1).max(3650).nullable().optional(),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const result = await listAccessCodes();
  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات الكود غير صالحة" }, { status: 400 });
  }

  const result = await createAccessCode(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 503 });
  }
  return NextResponse.json({ ok: true, code: result.record }, { status: 201 });
}
