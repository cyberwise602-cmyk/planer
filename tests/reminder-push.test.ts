import { afterEach, describe, expect, it, vi } from "vitest";
import { isPushEndpoint, upcomingSlots } from "@/lib/server/reminder-push";
import { GET } from "@/app/api/push/dispatch/route";
import * as auth from "@/lib/server/auth";
import * as access from "@/lib/server/access-codes";
import { sendNotification } from "web-push";

vi.mock("web-push", () => ({ sendNotification: vi.fn() }));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("background delivery", () => {
  it("merges simultaneous alerts and bounds the uploaded times", () => {
    expect(upcomingSlots([
      { at: 60000, sound: true }, { at: 120000, sound: false }, { at: 120000, sound: true },
      { at: 240000, sound: true }, { at: 130000, sound: false },
    ], 60000, 180000)).toEqual([{ at: 120000, sound: true }, { at: 180000, sound: false }]);
  });
  it("only accepts HTTPS push providers", () => {
    expect(isPushEndpoint("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(isPushEndpoint("https://fcm.googleapis.com.example.org/")).toBe(false);
    expect(isPushEndpoint("http://push.apple.com/path")).toBe(false);
    expect(isPushEndpoint("https://localhost:3000/")).toBe(false);
  });
  it("rejects unauthenticated scheduling requests", async () => {
    expect((await GET(new Request("https://example.org/api/push/dispatch"))).status).toBe(401);
  });
  it.each([true, false])("checks code activation (%s) before dispatching any reminder", async active => {
    for (const key of ["CRON_SECRET", "NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "NEXT_PUBLIC_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"])
      vi.stubEnv(key, "test");
    const row = {
      id: "one", revision: "old", code_id: "code", mode: "supabase",
      subscription: { endpoint: "https://push.apple.com/one" },
      slots: [{ at: Date.now() - 60000, sound: false }],
    };
    const query = {
      delete: vi.fn().mockReturnThis(), update: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(),
      gt: vi.fn().mockReturnThis(), lte: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(), limit: async () => ({ data: [row] }), maybeSingle: async () => ({ data: { id: row.id } }),
    };
    vi.spyOn(auth, "getSupabaseAdminClient").mockReturnValue({ from: () => query } as unknown as ReturnType<typeof auth.getSupabaseAdminClient>);
    vi.spyOn(access, "isAccessCodeStillActive").mockResolvedValue(active);
    const response = await GET(new Request("https://example.org/api/push/dispatch", { headers: { authorization: "Bearer test" } }));
    expect(await response.json()).toEqual({ sent: Number(active), failed: 0 });
    expect(sendNotification).toHaveBeenCalledTimes(Number(active));
    if (!active) expect(query.delete).toHaveBeenCalledTimes(2);
    else expect(query.update).toHaveBeenCalledWith({ slots: [], next_at: null });
  });
});
