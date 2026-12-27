import { NextResponse } from "next/server";

// Legacy clients must retain their queue. New clients use authenticated RLS writes.
export async function POST() {
  return NextResponse.json({ ok:false, error:"upgrade_required" },{status:410});
}
