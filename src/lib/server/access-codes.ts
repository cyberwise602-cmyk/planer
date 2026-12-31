import { getMongoDb, mongoConfigured, mongoAdminError } from "./mongodb";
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
  mode: "mongodb" | "stateless";
}

type CodeDocument = Omit<AccessCodeRecord, "id" | "mode"> & {
  _id: string;
  codeHash: string;
  usedDevices: { deviceId: string; activatedAt: string }[];
};

async function accessCodes() {
  return (await getMongoDb()).collection<CodeDocument>("access_codes");
}

function mapRow(row: CodeDocument): AccessCodeRecord {
  return {
    id: row._id, mode: "mongodb", code: row.code, label: row.label,
    isActive: row.isActive, maxUses: row.maxUses, usesCount: row.usesCount,
    expiresAt: row.expiresAt, createdAt: row.createdAt, lastUsedAt: row.lastUsedAt,
  };
}

export async function listAccessCodes(): Promise<{ mode: AccessCodeRecord["mode"]; codes: AccessCodeRecord[]; error?: string }> {
  if (!mongoConfigured() && !process.env.VERCEL) {
    try {
      await prepareLocalRevocations();
      return { mode: "stateless", codes: [] };
    } catch {
      return { mode: "stateless", codes: [], error: storageError };
    }
  }
  try {
    const rows = await (await accessCodes()).find({}, { projection: { usedDevices: 0, codeHash: 0 } })
      .sort({ createdAt: -1 }).toArray();
    return { mode: "mongodb", codes: rows.map(mapRow) };
  } catch (error) {
    return { mode: "mongodb", codes: [], error: mongoAdminError(error) };
  }
}

export async function createAccessCode(input: {
  label: string;
  maxUses?: number;
  expiresInDays?: number | null;
}): Promise<{ ok: true; record: AccessCodeRecord } | { ok: false; error: string }> {
  const label = input.label.trim().slice(0, 120) || "مستخدمة جديدة";
  const maxUses = Math.max(1, Math.min(100, Math.floor(input.maxUses || 1)));
  const expiresInDays = input.expiresInDays && input.expiresInDays > 0 ? Math.min(3650, Math.floor(input.expiresInDays)) : null;

  if (mongoConfigured() || process.env.VERCEL) {
    const expiresAt = expiresInDays ? new Date(Date.now() + expiresInDays * 86_400_000).toISOString() : null;
    for (let attempt = 0; ; attempt++) {
      const code = generateReadableCode();
      const row: CodeDocument = {
        _id: crypto.randomUUID(), code, codeHash: hashCodeForStorage(code), label, maxUses,
        isActive: true, usesCount: 0, usedDevices: [], expiresAt,
        createdAt: new Date().toISOString(), lastUsedAt: null,
      };
      try {
        const collection = await accessCodes();
        await collection.insertOne(row);
        return { ok: true, record: mapRow(row) };
      } catch (error) {
        if ((error as { code?: number }).code === 11000 && attempt < 2) continue;
        return { ok: false, error: mongoAdminError(error) };
      }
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
  try {
    const result = await (await accessCodes()).updateOne({ _id: id }, { $set: { isActive } });
    return result.matchedCount ? { ok: true } : { ok: false, error: "الكود غير موجود." };
  } catch (error) {
    return { ok: false, error: mongoAdminError(error) };
  }
}

export async function deleteAccessCode(id: string): Promise<{ ok: boolean; error?: string }> {
  try {
    if (signedCodeId.test(id)) await revokeSignedCode(id);
    else await (await accessCodes()).deleteOne({ _id: id });
    return { ok: true };
  } catch (error) {
    return { ok: false, error: mongoAdminError(error) };
  }
}

export type VerifyCodeResult =
  | { ok: true; userId: string; codeId: string; label: string; mode: "mongodb" | "stateless"; expiresAt: string | null }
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

  try {
    const codes = await accessCodes();
    const codeHash = hashCodeForStorage(normalized);
    const now = new Date().toISOString();
    const device = { deviceId: deviceId || crypto.randomUUID(), activatedAt: now };
    // Test capacity and bind the device in one atomic write, including when
    // two different devices redeem the final available slot concurrently.
    const bound = { $in: [{ $literal: device.deviceId }, "$usedDevices.deviceId"] };
    const row = await codes.findOneAndUpdate(
      {
        codeHash, isActive: true,
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
        $expr: { $or: [bound, { $lt: ["$usesCount", "$maxUses"] }] },
      },
      [{ $set: {
        lastUsedAt: now,
        usesCount: { $cond: [bound, "$usesCount", { $add: ["$usesCount", 1] }] },
        usedDevices: { $cond: [bound, "$usedDevices", { $concatArrays: ["$usedDevices", { $literal: [device] }] }] },
      } }],
      { returnDocument: "after" },
    );
    if (!row) {
      const existing = await codes.findOne({ codeHash });
      if (!existing) return { ok: false, error: "invalid_code" };
      if (!existing.isActive) return { ok: false, error: "revoked" };
      if (existing.expiresAt && existing.expiresAt <= now) return { ok: false, error: "expired" };
      return { ok: false, error: "max_uses_reached" };
    }
    return {
      ok: true, expiresAt: row.expiresAt,
      userId: `u_${row._id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 16)}`,
      codeId: row._id, label: row.label, mode: "mongodb",
    };
  } catch {
    return { ok: false, error: "unavailable" };
  }
}

export async function isAccessCodeStillActive(codeId: string, mode: AccessCodeRecord["mode"]): Promise<boolean> {
  if (mode === "stateless") return !(await isSignedCodeRevoked(codeId));
  const codes = await accessCodes();
  return !!await codes.findOne({
    _id: codeId, isActive: true,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date().toISOString() } }],
  }, { projection: { _id: 1 } });
}
