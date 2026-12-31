import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setAccessSessionCookie } from "@/lib/server/auth";
import { verifyAndActivateCode } from "@/lib/server/access-codes";

export const runtime = "nodejs";

const verifySchema = z.object({
  code: z.string().min(4).max(120),
  deviceId: z.string().min(4).max(120).optional().default(""),
});

const ERROR_MESSAGES: Record<string, string> = {
  invalid_code: "كود الدخول غير صحيح. تأكدي من الكود المرسل لكِ من الأدمن.",
  revoked: "لم يعد هذا الكود صالحًا. اطلبي كودًا جديدًا من الإدارة.",
  unavailable: "تعذّر التحقق من الكود حاليًا. حاولي مرة أخرى.",
  expired: "انتهت صلاحية هذا الكود. اطلبي كودًا جديدًا من الأدمن.",
  max_uses_reached: "تم استخدام هذا الكود بالفعل على الحد الأقصى من الأجهزة.",
};

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "أدخلي كود الدخول أولاً" }, { status: 400 });
  }

  const result = await verifyAndActivateCode(parsed.data.code, parsed.data.deviceId);
  if (!result.ok) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return NextResponse.json(
      { ok: false, code: result.error, error: ERROR_MESSAGES[result.error] || "كود غير صالح" },
      { status: result.error === "unavailable" ? 503 : 403 }
    );
  }

  const res = NextResponse.json({
    ok: true,
    userId: result.userId,
    codeId: result.codeId,
    label: result.label,
    mode: result.mode,
  });
  setAccessSessionCookie(res, {
    userId: result.userId,
    codeId: result.codeId,
    label: result.label,
    mode: result.mode,
    deviceId: parsed.data.deviceId || "web",
  }, result.expiresAt);
  return res;
}
