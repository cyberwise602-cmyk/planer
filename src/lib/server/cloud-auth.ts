import { createHmac } from "node:crypto";
import { betterAuth } from "better-auth/minimal";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { getMongoDb } from "./mongodb";
import { origin, cloudConfigured, authSecret, mailConfigured } from "./cloud-config";

async function sendLink(email: string, url: string, subject: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.AUTH_EMAIL_FROM, to: email, subject, text: subject + "\n" + url }),
  });
  if (!response.ok) throw new Error("Email delivery failed");
}

export async function cloudAuth(codeId: string) {
  const secret = authSecret();
  if (!secret || !cloudConfigured()) throw new Error("Cloud accounts are not configured");
  const db = await getMongoDb();
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
  return betterAuth({
    baseURL: origin(),
    // A browser switching access codes must sign in again for cloud data.
    secret: createHmac("sha256", secret).update("my2027-cloud:" + codeId).digest("hex"),
    database: mongodbAdapter(db),
    account: { accountLinking: { enabled: false } },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: mailConfigured(),
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: mailConfigured() ? async ({ user, url }) => {
        await sendLink(user.email, url, "MY 2027 — إعادة تعيين كلمة المرور");
      } : undefined,
    },
    emailVerification: mailConfigured() ? {
      sendOnSignUp: true,
      sendVerificationEmail: async ({ user, url }) => {
        await sendLink(user.email, url, "MY 2027 — تأكيد البريد الإلكتروني");
      },
    } : undefined,
    socialProviders: clientId && clientSecret ? { google: { clientId, clientSecret } } : {},
  });
}
