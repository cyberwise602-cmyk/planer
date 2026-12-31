import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/access/session/route";
import * as auth from "@/lib/server/auth";
import { deleteAccessCode, verifyAndActivateCode } from "@/lib/server/access-codes";

const cookie = vi.hoisted(() => ({ value: "" }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => cookie }) }));

function sessionFor(codeId: string, mode: auth.AccessSession["mode"]) {
  cookie.value = auth.createAccessSessionToken({
    codeId, mode, userId: "user", deviceId: "device", label: "test",
  });
}

describe("access code revocation", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "my2027-test-"));
    vi.stubEnv("ACCESS_REVOCATIONS_DIR", dir);
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    cookie.value = "";
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  });

  it("locks existing sessions and rejects reuse of a deleted M27 code on any device", async () => {
    const old = auth.generateStatelessCode();
    expect((await verifyAndActivateCode(old.code, "device")).ok).toBe(true);
    sessionFor(old.codeId, "stateless");
    expect((await GET()).status).toBe(200);

    expect(await deleteAccessCode(old.codeId)).toEqual({ ok: true });
    const denied = await GET();
    expect(denied.status).toBe(403);
    expect(denied.cookies.get(auth.ACCESS_COOKIE_NAME)?.maxAge).toBe(0);
    expect(denied.headers.get("cache-control")).toContain("no-store");
    for (const device of ["device", "another-device"]) {
      expect(await verifyAndActivateCode(old.code.toLowerCase(), device)).toEqual({ ok: false, error: "revoked" });
    }
    const next = auth.generateStatelessCode();
    expect((await verifyAndActivateCode(next.code, "device")).ok).toBe(true);
    sessionFor(next.codeId, "stateless");
    expect((await GET()).status).toBe(200);
  });

  it("does not accept cached sessions or report successful deletion without a persistent store", async () => {
    vi.stubEnv("VERCEL", "1");
    const old = auth.generateStatelessCode();
    sessionFor(old.codeId, "stateless");
    expect((await deleteAccessCode(old.codeId)).ok).toBe(false);
    expect((await verifyAndActivateCode(old.code, "device")).ok).toBe(false);
    const retry = await GET();
    expect(retry.status).toBe(503);
    expect(retry.headers.get("set-cookie")).toBeNull();
  });

  it("uses Supabase for legacy signed codes after moving to Vercel", async () => {
    vi.stubEnv("VERCEL", "1");
    const old = auth.generateStatelessCode();
    sessionFor(old.codeId, "stateless");
    const ids = new Set<string>();
    const query = {
      upsert: async ({ code_id }: { code_id: string }) => {
        ids.add(code_id);
        return { error: null };
      },
      select: vi.fn().mockReturnThis(),
      eq: (_column: string, id: string) => ({
        maybeSingle: async () => ({ data: ids.has(id) ? { code_id: id } : null }),
      }),
    };
    vi.spyOn(auth, "getSupabaseAdminClient").mockReturnValue({
      from: (table: string) => {
        expect(table).toBe("revoked_signed_codes");
        return query;
      },
    } as unknown as ReturnType<typeof auth.getSupabaseAdminClient>);
    expect((await GET()).status).toBe(200);
    expect(await deleteAccessCode(old.codeId)).toEqual({ ok: true });
    expect((await GET()).status).toBe(403);
    expect(await verifyAndActivateCode(old.code, "device")).toEqual({ ok: false, error: "revoked" });
  });

  it("requires an active Supabase record even when the browser still has a signed cookie", async () => {
    sessionFor("e881c667-001a-404b-8328-895861e90976", "supabase");
    const maybeSingle = vi.fn()
      .mockResolvedValueOnce({ data: { is_active: true, expires_at: null } })
      .mockResolvedValueOnce({ error: new Error("connection failed") })
      .mockResolvedValueOnce({ data: { is_active: false } })
      .mockResolvedValue({ data: null });
    const query = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), maybeSingle };
    vi.spyOn(auth, "getSupabaseAdminClient").mockReturnValue({
      from: () => query,
    } as unknown as ReturnType<typeof auth.getSupabaseAdminClient>);
    expect((await GET()).status).toBe(200);
    expect((await GET()).status).toBe(503);
    expect((await GET()).status).toBe(403);
    expect((await GET()).status).toBe(403);
    expect((await verifyAndActivateCode("MY27-ABCD-EFGH", "device")).ok).toBe(false);
  });
});
