import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { mongoAdminError } from "@/lib/server/mongodb";
import { supportTickets } from "@/lib/server/support";
import { getAdminSession } from "@/lib/server/auth";

export const runtime = "nodejs";

const patchSchema = z.object({
  status: z.enum(["open", "in_progress", "resolved", "closed"]),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "طلب غير صالح" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "حالة غير صالحة" }, { status: 400 });
  }

  try {
    const result = await (await supportTickets()).updateOne({ _id: id }, {
      $set: { status: parsed.data.status, updatedAt: new Date().toISOString() },
    });
    return NextResponse.json({ ok: !!result.matchedCount }, { status: result.matchedCount ? 200 : 404 });
  } catch (error) {
    return NextResponse.json({ error: mongoAdminError(error) }, { status: 503 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    await (await supportTickets()).deleteOne({ _id: id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: mongoAdminError(error) }, { status: 503 });
  }
}
