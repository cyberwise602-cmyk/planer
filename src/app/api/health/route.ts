import { cloudConfigured } from "@/lib/server/cloud-config";
import { mongoConfigured } from "@/lib/server/mongodb";
import { pushConfigured } from "@/lib/server/reminder-push";
import { NextResponse } from "next/server";
import { getAIProviderStatus } from "@/lib/domain/ai";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "MY 2027 Life OS",
    timestamp: new Date().toISOString(),
    integrations: {
      mongodb: mongoConfigured(),
      cloudAccounts: cloudConfigured(),
      ai: getAIProviderStatus().configured,
      webPush: pushConfigured(),
      payments: Boolean(process.env.PAYMENT_PROVIDER && process.env.PAYMENT_SECRET_KEY),
      googleCalendar: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    },
  });
}
