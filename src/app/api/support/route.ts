import { requireAccessSession } from "@/lib/server/access-session";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/server/auth";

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
  const senderLabel = (accessSession?.label || parsed.data.senderLabel || "").trim().slice(0, 120) || null;
  const accessCodeId = accessSession?.codeId || null;

  const sb = getSupabaseAdminClient();
  if (!sb) {
    return NextResponse.json({
      ok: true,
      persisted: false,
      receivedAt,
    });
  }

  const email = parsed.data.email?.trim() || null;
  const subject = parsed.data.subject.trim();
  const message = parsed.data.message.trim();

  // Try inserting with sender metadata (migration 0005)
  let insertResult = await sb
    .from("support_requests")
    .insert({
      email,
      subject,
      message,
      status: "open",
      sender_label: senderLabel,
      access_code_id: accessCodeId,
    })
    .select("id, created_at")
    .single();

  // Graceful fallback if migration 0005 hasn't been applied yet
  if (insertResult.error && insertResult.error.message.includes("column")) {
    const labeledSubject = senderLabel ? `[${senderLabel}] ${subject}`.slice(0, 160) : subject;
    insertResult = await sb
      .from("support_requests")
      .insert({
        email,
        subject: labeledSubject,
        message,
        status: "open",
      })
      .select("id, created_at")
      .single();
  }

  if (insertResult.error) {
    return NextResponse.json(
      { ok: false, persisted: false, error: "تعذر حفظ الرسالة في الخادم حاليًا." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    persisted: true,
    id: insertResult.data.id,
    receivedAt: insertResult.data.created_at || receivedAt,
  });
}
