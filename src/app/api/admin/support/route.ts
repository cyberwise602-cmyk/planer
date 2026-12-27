import { NextResponse } from "next/server";
import { getAdminSession, getSupabaseAdminClient } from "@/lib/server/auth";

export const runtime = "nodejs";

export interface AdminSupportTicket {
  id: string;
  email: string | null;
  subject: string;
  message: string;
  status: "open" | "in_progress" | "resolved" | "closed";
  senderLabel: string | null;
  accessCodeId: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const sb = getSupabaseAdminClient();
  if (!sb) {
    return NextResponse.json({ mode: "unconfigured", tickets: [] as AdminSupportTicket[] });
  }

  const { data, error } = await sb
    .from("support_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json({
      mode: "unconfigured",
      tickets: [] as AdminSupportTicket[],
      error: error.message,
    });
  }

  const tickets: AdminSupportTicket[] = (data || []).map((row) => ({
    id: row.id,
    email: row.email || null,
    subject: row.subject || "",
    message: row.message || "",
    status: row.status || "open",
    senderLabel: row.sender_label || null,
    accessCodeId: row.access_code_id || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  }));

  return NextResponse.json({ mode: "supabase", tickets });
}
