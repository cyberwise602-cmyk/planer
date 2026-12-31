import { mongoConfigured } from "./mongodb";

export function origin() {
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/$/, "") ||
    (domain ? `https://${domain}` : process.env.NODE_ENV === "development" ? "http://localhost:3000" : "");
}

export function authSecret() {
  return process.env.BETTER_AUTH_SECRET?.trim() || process.env.ACCESS_CODE_SECRET?.trim();
}

export function cloudConfigured() {
  return Boolean(mongoConfigured() && origin() && authSecret());
}

export function mailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.AUTH_EMAIL_FROM);
}
