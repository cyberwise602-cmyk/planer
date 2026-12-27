import { NextResponse } from "next/server";
import { getAIProviderStatus } from "@/lib/domain/ai";

export async function GET() {
  return NextResponse.json(getAIProviderStatus());
}
