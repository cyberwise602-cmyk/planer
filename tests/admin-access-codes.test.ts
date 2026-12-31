import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "mongodb";
import * as mongo from "@/lib/server/mongodb";
import { hashCodeForStorage } from "@/lib/server/auth";
import { createAccessCode, listAccessCodes } from "@/lib/server/access-codes";

beforeEach(() => {
  vi.stubEnv("MONGODB_URI", "mongodb://test.invalid");
  vi.stubEnv("VERCEL", "1");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("admin access code creation", () => {
  it("requires persistent storage on Vercel", async () => {
    vi.stubEnv("MONGODB_URI", "");
    expect((await listAccessCodes()).error).toContain("MONGODB_URI");
    expect((await createAccessCode({ label: "test" })).ok).toBe(false);
  });

  it.each([
    [13, "صلاحية"], [18, "MONGODB_URI"], [8000, "MONGODB_URI"], [6, "الاتصال"],
  ] as const)("reports %s without revealing credentials or issuing a fallback code", async (code, message) => {
    vi.spyOn(mongo, "getMongoDb").mockRejectedValue({ code, message: "sensitive row contents" });
    const listing = await listAccessCodes();
    expect(listing.error).toContain(message);
    const result = await createAccessCode({ label: "اختبار" });
    expect(result).toEqual({ ok: false, error: listing.error });
    expect(JSON.stringify(result)).not.toContain("sensitive");
  });

  it("retries a confirmed collision with a fresh code", async () => {
    const insertOne = vi.fn().mockRejectedValueOnce({ code: 11000 }).mockResolvedValueOnce({});
    vi.spyOn(mongo, "getMongoDb").mockResolvedValue({ collection: () => ({ insertOne }) } as unknown as Db);
    const result = await createAccessCode({ label: "  اختبار  ", maxUses: 3 });
    const [first, second] = insertOne.mock.calls.map(call => call[0]);
    expect(second.code).not.toBe(first.code);
    expect(second.codeHash).toBe(hashCodeForStorage(second.code));
    expect(result).toMatchObject({ ok: true, record: {
      id: second._id, label: "اختبار", code: second.code, mode: "mongodb", maxUses: 3,
    } });
  });
});
