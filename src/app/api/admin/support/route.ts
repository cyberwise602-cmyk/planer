import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/server/auth";
import { mongoAdminError } from "@/lib/server/mongodb";
import { supportTickets } from "@/lib/server/support";

export const runtime = "nodejs";

export async function GET() {
  if (!await getAdminSession()) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  try {
    const records = await (await supportTickets()).find().sort({ createdAt: -1 }).limit(200).toArray();
    const tickets = records.map(({ _id, ...ticket }) => ({ ...ticket, id: _id }));
    return NextResponse.json({ mode: "mongodb", tickets }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    return NextResponse.json({ mode: "unconfigured", tickets: [], error: mongoAdminError(error) }, { status: 503 });
  }
}
