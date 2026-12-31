import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const ADMIN_COOKIE_NAME = "my2027_admin_session";
export const ACCESS_COOKIE_NAME = "my2027_access_session";

const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const ACCESS_SESSION_TTL_MS = 365 * 24 * 60 * 60 * 1000; // 1 year

// Salted SHA-256 fallback digest; override in production with ADMIN_PASSWORD env var.
const FALLBACK_ADMIN_SALT = "my2027-admin-salt-v1:";
const FALLBACK_ADMIN_DIGEST = "b0b61fbfeb36ac9d5515175c21e21b6b3b70ea8e9641670ad6ac91e8eaa52526";

function getSigningSecret(): string {
  const configured = process.env.ACCESS_CODE_SECRET?.trim() || process.env.ADMIN_PASSWORD?.trim();
  if (configured) {
    return crypto.createHash("sha256").update(`my2027-secret-v1:${configured}`).digest("hex");
  }
  return crypto.createHash("sha256").update(`my2027-secret-v1:${FALLBACK_ADMIN_DIGEST}`).digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
}

export function verifyAdminPassword(candidate: string): boolean {
  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envPassword) {
    const candidateHash = crypto.createHash("sha256").update(candidate).digest("hex");
    const expectedHash = crypto.createHash("sha256").update(envPassword).digest("hex");
    return safeEqualHex(candidateHash, expectedHash);
  }
  const candidateHash = crypto.createHash("sha256").update(`${FALLBACK_ADMIN_SALT}${candidate}`).digest("hex");
  return safeEqualHex(candidateHash, FALLBACK_ADMIN_DIGEST);
}

export function signPayload(payload: object): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSigningSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySignedPayload<T>(token: string | undefined | null): T | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac("sha256", getSigningSecret()).update(body).digest("base64url");
  if (!safeEqualHex(sig, expected)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export interface AdminSession {
  role: "admin";
  iat: number;
  exp: number;
}

export interface AccessSession {
  userId: string;
  codeId: string;
  label: string;
  mode: "supabase" | "stateless";
  deviceId: string;
  iat: number;
  exp: number;
}

export function createAdminSessionToken(): string {
  const now = Date.now();
  return signPayload({ role: "admin", iat: now, exp: now + ADMIN_SESSION_TTL_MS } satisfies AdminSession);
}

export function createAccessSessionToken(data: Omit<AccessSession, "iat" | "exp">, expiresAt?: string | null): string {
  const now = Date.now();
  const exp = Math.min(now + ACCESS_SESSION_TTL_MS, expiresAt ? Date.parse(expiresAt) : Infinity);
  return signPayload({ ...data, iat: now, exp } satisfies AccessSession);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const raw = store.get(ADMIN_COOKIE_NAME)?.value;
  const session = verifySignedPayload<AdminSession>(raw);
  if (!session || session.role !== "admin" || session.exp < Date.now()) return null;
  return session;
}

export async function getAccessSession(): Promise<AccessSession | null> {
  const store = await cookies();
  const raw = store.get(ACCESS_COOKIE_NAME)?.value;
  const session = verifySignedPayload<AccessSession>(raw);
  if (!session || !session.userId || !session.codeId || session.exp < Date.now()) return null;
  return session;
}

export function setAdminSessionCookie(res: NextResponse) {
  res.cookies.set(ADMIN_COOKIE_NAME, createAdminSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(ADMIN_SESSION_TTL_MS / 1000),
  });
}

export function clearAdminSessionCookie(res: NextResponse) {
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export function setAccessSessionCookie(res: NextResponse, session: Omit<AccessSession, "iat" | "exp">, expiresAt?: string | null) {
  res.cookies.set(ACCESS_COOKIE_NAME, createAccessSessionToken(session, expiresAt), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(ACCESS_SESSION_TTL_MS / 1000),
  });
}

export function clearAccessSessionCookie(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

// --- Stateless HMAC-signed Access Codes (work on Vercel without any DB) ---
// Format: M27-<payloadBase64Url>-<sig12>
// Payload: "<id6>.<expDayOr0>" (expDay = UTC days since epoch)
export function generateStatelessCode(expiresInDays?: number | null): {
  code: string;
  codeId: string;
  userId: string;
  expiresAt: string | null;
} {
  const rawId = crypto.randomBytes(5).toString("hex").toUpperCase(); // 10 hex chars
  const expDay =
    expiresInDays && expiresInDays > 0
      ? Math.floor((Date.now() + expiresInDays * 86_400_000) / 86_400_000)
      : 0;
  const payloadStr = `${rawId}.${expDay}`;
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`m27-code:${payloadStr}`)
    .digest("hex")
    .slice(0, 10)
    .toUpperCase();
  const code = `M27-${rawId}-${expDay.toString(36).toUpperCase()}-${sig}`;
  const expiresAt = expDay > 0 ? new Date((expDay + 1) * 86_400_000 - 1).toISOString() : null;
  return {
    code,
    codeId: rawId.toLowerCase(),
    userId: `u_${rawId.toLowerCase()}`,
    expiresAt,
  };
}

export function verifyStatelessCode(input: string): {
  valid: boolean;
  expired?: boolean;
  codeId?: string;
  userId?: string;
  expiresAt?: string | null;
} {
  const normalized = input.trim().toUpperCase().replace(/\s+/g, "");
  const match = /^M27-([0-9A-F]{10})-([0-9A-Z]+)-([0-9A-F]{10})$/.exec(normalized);
  if (!match) return { valid: false };
  const [, rawId, expDay36, providedSig] = match;
  const expDay = parseInt(expDay36, 36);
  if (!Number.isFinite(expDay) || expDay < 0) return { valid: false };

  const payloadStr = `${rawId}.${expDay}`;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`m27-code:${payloadStr}`)
    .digest("hex")
    .slice(0, 10)
    .toUpperCase();

  if (!safeEqualHex(providedSig, expectedSig)) return { valid: false };

  const nowDay = Math.floor(Date.now() / 86_400_000);
  if (expDay > 0 && nowDay > expDay) {
    return {
      valid: false,
      expired: true,
      codeId: rawId.toLowerCase(),
      expiresAt: new Date((expDay + 1) * 86_400_000 - 1).toISOString(),
    };
  }

  return {
    valid: true,
    codeId: rawId.toLowerCase(),
    userId: `u_${rawId.toLowerCase()}`,
    expiresAt: expDay > 0 ? new Date((expDay + 1) * 86_400_000 - 1).toISOString() : null,
  };
}

// --- Supabase Service-Role Admin Client ---
export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

let supabaseAdmin: SupabaseClient | null = null;

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) return null;
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
      process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
      {
        auth: { persistSession: false, autoRefreshToken: false },
      }
    );
  }
  return supabaseAdmin;
}

export function hashCodeForStorage(code: string): string {
  return crypto.createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}

export function generateReadableCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous 0/O/1/I
  const chunk = (len: number) =>
    Array.from(crypto.randomBytes(len), (b) => alphabet[b % alphabet.length]).join("");
  return `MY27-${chunk(4)}-${chunk(4)}`;
}

export function sanitizeUserNamespace(id: string): string {
  return id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "default";
}
