import crypto from "crypto";
import {
  isSignedCodeRevoked,
  prepareLocalRevocations,
  revokeSignedCode,
  signedCodeId,
  storageError,
} from "./code-revocations";
import {
  generateReadableCode,
  generateStatelessCode,
  getSupabaseAdminClient,
  hashCodeForStorage,
  verifyStatelessCode,
} from "@/lib/server/auth";

export interface AccessCodeRecord {
  id: string;
  code: string;
  label: string;
  isActive: boolean;
  maxUses: number;
  usesCount: number;
  expiresAt: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  mode: "supabase" | "stateless";
}

interface SupabaseAccessCodeRow {
  id: string;
  code: string;
  code_hash: string;
  label: string;
  is_active: boolean;
  max_uses: number;
  uses_count: number;
  used_devices: { deviceId: string; activatedAt: string }[];
  expires_at: string | null;
  created_at: string;
  last_used_at: string | null;
}

function mapRow(row: SupabaseAccessCodeRow): AccessCodeRecord {
  return {
    id: row.id,
    code: row.code,
    label: row.label,
    isActive: row.is_active,
    maxUses: row.max_uses,
    usesCount: row.uses_count,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at,
    mode: "supabase",
  };
}

// Only expose a known diagnostic code to the admin. Database messages and
// details may include a generated code, a label or a credential.
function accessCodeError(error: { code?: string } | null, status: number) {
  const code = error?.code ?? "";
  const repair = "شغّل ملف 0008_repair_access_codes.sql في محرر SQL بمشروع Supabase ثم حدّث القائمة.";
  if (code === "PGRST205" || code === "42P01") {
    return `جدول access_codes غير متاح (${code}). ${repair}`;
  }
  if (code === "PGRST204" || code === "42703") {
    return `بنية جدول access_codes غير مكتملة (${code}). ${repair}`;
  }
  if (code === "42501" || status === 403) {
    return `لا يملك الخادم صلاحية إدارة الأكواد (${code === "42501" ? code : "403"}). تحقّق من مفتاح SUPABASE_SERVICE_ROLE_KEY وصلاحياته. ${repair}`;
  }
  if (status === 401 || ["PGRST301", "PGRST302", "PGRST303"].includes(code)) {
    return "رفض Supabase مفتاح الخادم. تأكد أن SUPABASE_SERVICE_ROLE_KEY وNEXT_PUBLIC_SUPABASE_URL يخصّان المشروع نفسه ثم أعد نشر التطبيق.";
  }
  if (code === "23505") return "تكرّر كود موجود. أعد محاولة الإنشاء.";
  if (status === 0 || status >= 500) {
    return "تعذّر الاتصال بقاعدة الأكواد. تحقّق من حالة مشروع Supabase ثم حدّث القائمة قبل إعادة المحاولة.";
  }
  const diagnostic = /^(?:PGRST\d{3}|[A-Z0-9]{5})$/.test(code) ? code : status;
  return `تعذّرت إدارة أكواد الدخول (${diagnostic}). راجع سجلات قاعدة البيانات في Supabase.`;
}

export async function listAccessCodes(): Promise<{ mode: "supabase" | "stateless"; codes: AccessCodeRecord[]; error?: string }> {
  const sb = getSupabaseAdminClient();
  if (!sb) {
    try {
      await prepareLocalRevocations();
      return { mode: "stateless", codes: [] };
    } catch {
      return { mode: "stateless", codes: [], error: storageError };
    }
  }
  const { data, error, status } = await sb
    .from("access_codes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return { mode: "supabase", codes: [], error: accessCodeError(error, status) };
  }
  return { mode: "supabase", codes: (data as SupabaseAccessCodeRow[]).map(mapRow) };
}

export async function createAccessCode(input: {
  label: string;
  maxUses?: number;
  expiresInDays?: number | null;
}): Promise<{ ok: true; record: AccessCodeRecord } | { ok: false; error: string }> {
  const label = input.label.trim().slice(0, 120) || "مستخدمة جديدة";
  const maxUses = Math.max(1, Math.min(100, Math.floor(input.maxUses || 1)));
  const expiresInDays = input.expiresInDays && input.expiresInDays > 0 ? Math.min(3650, Math.floor(input.expiresInDays)) : null;

  const sb = getSupabaseAdminClient();
  if (sb) {
    const expiresAt = expiresInDays ? new Date(Date.now() + expiresInDays * 86_400_000).toISOString() : null;
    // Retry only an explicit uniqueness violation. A network timeout might
    // mean the insert committed but the response did not reach us.
    for (let attempt = 0; ; attempt++) {
      const code = generateReadableCode();
      const { data, error, status } = await sb
        .from("access_codes")
        .insert({
          code,
          code_hash: hashCodeForStorage(code),
          label,
          is_active: true,
          max_uses: maxUses,
          uses_count: 0,
          used_devices: [],
          expires_at: expiresAt,
        })
        .select("*")
        .single();

      if (!error && data) return { ok: true, record: mapRow(data as SupabaseAccessCodeRow) };
      if (error?.code === "23505" && attempt < 2) continue;
      return { ok: false, error: accessCodeError(error, status) };
    }
  }

  try {
    await prepareLocalRevocations();
  } catch {
    return { ok: false, error: storageError };
  }

  const generated = generateStatelessCode(expiresInDays);
  return {
    ok: true,
    record: {
      id: generated.codeId,
      code: generated.code,
      label,
      isActive: true,
      maxUses,
      usesCount: 0,
      expiresAt: generated.expiresAt,
      createdAt: new Date().toISOString(),
      lastUsedAt: null,
      mode: "stateless",
    },
  };
}

export async function toggleAccessCode(id: string, isActive: boolean): Promise<{ ok: boolean; error?: string }> {
  const sb = getSupabaseAdminClient();
  if (!sb) return { ok: false, error: "supabase_required" };
  const { error } = await sb.from("access_codes").update({ is_active: isActive }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteAccessCode(id: string): Promise<{ ok: boolean; error?: string }> {
  if (signedCodeId.test(id)) {
    try {
      await revokeSignedCode(id);
      return { ok: true };
    } catch {
      return { ok: false, error: storageError };
    }
  }
  const sb = getSupabaseAdminClient();
  if (!sb) return { ok: false, error: "supabase_required" };
  const { error } = await sb.from("access_codes").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export type VerifyCodeResult =
  | { ok: true; userId: string; codeId: string; label: string; mode: "supabase" | "stateless"; expiresAt: string | null }
  | { ok: false; error: "unavailable" | "invalid_code" | "revoked" | "expired" | "max_uses_reached" };

export async function verifyAndActivateCode(rawCode: string, deviceId: string): Promise<VerifyCodeResult> {
  const normalized = rawCode.trim().toUpperCase().replace(/\s+/g, "");
  if (!normalized || normalized.length < 6) {
    return { ok: false, error: "invalid_code" };
  }

  // Always check HMAC-signed stateless codes first if format matches M27-...
  if (normalized.startsWith("M27-")) {
    const check = verifyStatelessCode(normalized);
    if (!check.valid) {
      return { ok: false, error: check.expired ? "expired" : "invalid_code" };
    }
    try {
      if (await isSignedCodeRevoked(check.codeId!)) return { ok: false, error: "revoked" };
    } catch {
      return { ok: false, error: "unavailable" };
    }
    return {
      ok: true,
      expiresAt: check.expiresAt ?? null,
      userId: check.userId!,
      codeId: check.codeId!,
      label: "مستخدمة",
      mode: "stateless",
    };
  }

  // Check Supabase DB for MY27-... codes
  const sb = getSupabaseAdminClient();
  if (!sb) {
    return { ok: false, error: "invalid_code" };
  }

  const codeHash = hashCodeForStorage(normalized);
  const { data, error } = await sb
    .from("access_codes")
    .select("*")
    .eq("code_hash", codeHash)
    .maybeSingle();

  if (error) return { ok: false, error: "unavailable" };
  if (!data) {
    return { ok: false, error: "invalid_code" };
  }

  const row = data as SupabaseAccessCodeRow;
  if (!row.is_active) {
    return { ok: false, error: "revoked" };
  }
  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
    return { ok: false, error: "expired" };
  }

  const devices = Array.isArray(row.used_devices) ? row.used_devices : [];
  const safeDeviceId = deviceId || crypto.randomUUID();
  const alreadyBound = devices.some((d) => d.deviceId === safeDeviceId);

  if (!alreadyBound && row.uses_count >= row.max_uses) {
    return { ok: false, error: "max_uses_reached" };
  }
  const now = new Date().toISOString();
  const { data: updated, error: updateError } = await sb
    .from("access_codes")
    .update({
      last_used_at: now,
      ...(!alreadyBound && {
        uses_count: row.uses_count + 1,
        used_devices: [...devices, { deviceId: safeDeviceId, activatedAt: now }],
      }),
    })
    .eq("id", row.id)
    .eq("is_active", true)
    .select("id")
    .maybeSingle();
  if (updateError) return { ok: false, error: "unavailable" };
  if (!updated) return { ok: false, error: "revoked" };

  return {
    ok: true,
    expiresAt: row.expires_at,
    userId: `u_${row.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 16)}`,
    codeId: row.id,
    label: row.label,
    mode: "supabase",
  };
}

export async function isAccessCodeStillActive(codeId: string, mode: "supabase" | "stateless"): Promise<boolean> {
  if (mode === "stateless") return !(await isSignedCodeRevoked(codeId));
  const sb = getSupabaseAdminClient();
  if (!sb) throw new Error(storageError);
  const { data, error } = await sb
    .from("access_codes")
    .select("is_active, expires_at")
    .eq("id", codeId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return false;
  if (!data.is_active) return false;
  if (data.expires_at && new Date(data.expires_at).getTime() < Date.now()) return false;
  return true;
}
