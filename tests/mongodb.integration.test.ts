import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Db } from "mongodb";
import { getMongoDb } from "@/lib/server/mongodb";
import {
  createAccessCode, deleteAccessCode, isAccessCodeStillActive, listAccessCodes,
  toggleAccessCode, verifyAndActivateCode,
} from "@/lib/server/access-codes";

describe.skipIf(!process.env.MONGODB_TEST_URI)("MongoDB access codes", () => {
  const name = "my2027_test_" + randomUUID().replaceAll("-", "");
  let db: Db;
  beforeAll(async () => {
    vi.stubEnv("MONGODB_URI", process.env.MONGODB_TEST_URI!);
    vi.stubEnv("MONGODB_DB", name);
    db = await getMongoDb();
    expect(db.databaseName).toBe(name);
  }, 15000);
  afterAll(async () => {
    if (db?.databaseName === name) {
      try { await db.dropDatabase(); } finally { await db.client.close(); }
    }
    vi.unstubAllEnvs();
  });

  it("binds the last available device atomically and enforces deactivation and deletion", async () => {
    const created = await createAccessCode({ label: "اختبار", maxUses: 1 });
    if (!created.ok) throw Error(created.error);
    const { id, code } = created.record;
    const devices = ["$device-one", "device-two"];
    const attempts = await Promise.all(devices.map(device => verifyAndActivateCode(code, device)));
    expect(attempts.filter(r => r.ok)).toHaveLength(1);
    expect(attempts).toContainEqual({ ok: false, error: "max_uses_reached" });
    const bound = devices[attempts.findIndex(r => r.ok)];
    expect(await verifyAndActivateCode(code.toLowerCase(), bound)).toMatchObject({ ok: true, codeId: id });
    const listing = await listAccessCodes();
    expect(listing.codes).toEqual([{ ...created.record, usesCount: 1, lastUsedAt: expect.any(String) }]);
    await toggleAccessCode(id, false);
    expect(await isAccessCodeStillActive(id, "mongodb")).toBe(false);
    expect(await verifyAndActivateCode(code, bound)).toEqual({ ok: false, error: "revoked" });
    await toggleAccessCode(id, true);
    expect(await isAccessCodeStillActive(id, "mongodb")).toBe(true);
    await deleteAccessCode(id);
    expect(await isAccessCodeStillActive(id, "mongodb")).toBe(false);
    expect(await verifyAndActivateCode(code, bound)).toEqual({ ok: false, error: "invalid_code" });
  });

  it("blocks expired codes during activation and session refresh", async () => {
    const created = await createAccessCode({ label: "expired", expiresInDays: 1 });
    if (!created.ok) throw Error(created.error);
    const { id, code } = created.record;
    await db.collection<{_id: string; expiresAt: string}>("access_codes").updateOne(
      { _id: id }, { $set: { expiresAt: new Date(0).toISOString() } },
    );
    expect(await verifyAndActivateCode(code, "another")).toEqual({ ok: false, error: "expired" });
    expect(await isAccessCodeStillActive(id, "mongodb")).toBe(false);
  });
});
