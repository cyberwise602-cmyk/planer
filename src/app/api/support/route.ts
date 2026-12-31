import { requireAccessSession } from "@/lib/server/access-session";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { mongoConfigured } from "@/lib/server/mongodb";
import { supportTickets } from "@/lib/server/support";

export const runtime = "nodejs";

const ticketSchema = z.object({
  email: z.string().email().optional().or(z.literal("")),
  subject: z.string().min(2).max(160),
  message: z.string().min(5).max(3000),
  senderLabel: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }

  const parsed = ticketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "تأكدي من كتابة موضوع (حرفان على الأقل) ورسالة (5 أحرف على الأقل)." },
      { status: 400 }
    );
  }

  const receivedAt = new Date().toISOString();
  const { session: accessSession, response } = await requireAccessSession();
  if (response) return response;
  if (!mongoConfigured()) return NextResponse.json({ ok: true, persisted: false, receivedAt });
  const { email, subject, message, senderLabel } = parsed.data;
  try {
    const id = crypto.randomUUID();
    await (await supportTickets()).insertOne({
      _id: id, email: email?.trim() || null, subject: subject.trim(), message: message.trim(),
      senderLabel: (accessSession.label || senderLabel || "").trim().slice(0, 120) || null,
      accessCodeId: accessSession.codeId, status: "open", createdAt: receivedAt, updatedAt: receivedAt,
    });
    return NextResponse.json({ ok: true, persisted: true, id, receivedAt });
  } catch {
    return NextResponse.json(
      { ok: false, persisted: false, error: "تعذر حفظ الرسالة في الخادم حاليًا." },
      { status: 503 }
    );
  }
}
