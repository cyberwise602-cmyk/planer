import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getSupabaseAdminClient } from "./auth";

export const signedCodeId = /^[a-f0-9]{10}$/;
export const storageError = "تعذر الوصول إلى سجل إلغاء الأكواد. تحقّق من إعدادات التخزين على الخادم.";

function directory() {
  return process.env.ACCESS_REVOCATIONS_DIR?.trim() || path.join(process.cwd(), ".access-revocations");
}

// A serverless instance cannot persist a revocation for other instances.
export async function prepareLocalRevocations() {
  if (process.env.VERCEL) throw new Error("Supabase required on Vercel");
  await mkdir(directory(), { recursive: true, mode: 0o700 });
  await access(directory(), 6); // read and write
}

async function revokedOnDisk(id: string) {
  try {
    await access(path.join(directory(), id));
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

// M27 signatures remain valid after deletion. Check their IDs on every login
// and session refresh, including codes issued before Supabase was connected.
export async function isSignedCodeRevoked(id: string) {
  if (!signedCodeId.test(id)) return true;
  const sb = getSupabaseAdminClient();
  if (!sb) await prepareLocalRevocations();
  if (!process.env.VERCEL && await revokedOnDisk(id)) return true;
  if (!sb) return false;

  const { data, error } = await sb.from("revoked_signed_codes").select("code_id").eq("code_id", id).maybeSingle();
  if (error) throw error;
  return !!data;
}

export async function revokeSignedCode(id: string) {
  if (!signedCodeId.test(id)) throw new Error("Invalid signed code ID");
  const sb = getSupabaseAdminClient();
  if (sb) {
    const { error } = await sb.from("revoked_signed_codes").upsert({ code_id: id });
    if (error) throw error;
    return;
  }
  await prepareLocalRevocations();
  // One marker per ID avoids lost updates when two admins delete concurrently.
  await writeFile(path.join(directory(), id), "", { mode: 0o600 });
}
