import { afterEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@supabase/supabase-js";
import * as auth from "@/lib/server/auth";
import { createAccessCode, listAccessCodes } from "@/lib/server/access-codes";

function database(fetch: typeof globalThis.fetch) {
  const client = createClient("https://test.invalid", "test", {
    auth: { autoRefreshToken: false, persistSession: false },
    db: { retry: false },
    global: { fetch },
  });
  vi.spyOn(auth, "getSupabaseAdminClient").mockReturnValue(client);
}

afterEach(() => vi.restoreAllMocks());

describe("admin access code creation", () => {
  it.each([
    [404, "PGRST205", "0008_repair_access_codes.sql"],
    [400, "PGRST204", "بنية جدول"],
    [403, "42501", "صلاحية"],
    [401, "PGRST301", "SUPABASE_SERVICE_ROLE_KEY"],
    [503, "PGRST001", "الاتصال"],
  ] as const)("reports %s (%s) without revealing sensitive database details or issuing a fallback code", async (status, code, message) => {
    const fetch = vi.fn(async () => Response.json({ code, message: "sensitive row contents" }, { status }));
    database(fetch);
    const listing = await listAccessCodes();
    expect(listing.error).toContain(message);
    const result = await createAccessCode({ label: "اختبار" });
    expect(result).toEqual({ ok: false, error: listing.error });
    expect(JSON.stringify(result)).not.toContain("sensitive");
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("retries a confirmed collision with a fresh code and returns the stored record", async () => {
    const attempted: string[] = [];
    database(async (_, init) => {
      const row = JSON.parse(String(init?.body));
      expect(row.code_hash).toBe(auth.hashCodeForStorage(row.code));
      attempted.push(row.code);
      if (attempted.length === 1) return Response.json({ code: "23505" }, { status: 409 });
      return Response.json({ ...row, id: "saved", created_at: new Date().toISOString() }, { status: 201 });
    });
    const result = await createAccessCode({ label: "  اختبار  ", maxUses: 3 });
    expect(new Set(attempted).size).toBe(2);
    expect(result).toMatchObject({ ok: true, record: {
      id: "saved", label: "اختبار", code: attempted[1], mode: "supabase", maxUses: 3,
    } });
  });
});
