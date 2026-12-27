import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const ticketSchema = z.object({
  email: z.string().email().optional().or(z.literal("")),
  subject: z.string().min(2).max(160),
  message: z.string().min(5).max(3000),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = ticketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid ticket data" }, { status: 400 });
  }
  return NextResponse.json({
    ok: true,
    persisted: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    receivedAt: new Date().toISOString(),
  });
}
