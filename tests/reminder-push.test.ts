import { afterEach, describe, expect, it, vi } from "vitest";
import { isPushEndpoint, upcomingSlots } from "@/lib/server/reminder-push";
import { GET } from "@/app/api/push/dispatch/route";
import type { Db } from "mongodb";
import * as mongo from "@/lib/server/mongodb";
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
    for (const key of ["CRON_SECRET", "MONGODB_URI", "NEXT_PUBLIC_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT"])
      vi.stubEnv(key, "test");
    const row = {
      _id: "one", revision: "old", code_id: "code", mode: "mongodb",
      subscription: { endpoint: "https://push.apple.com/one" },
      slots: [{ at: Date.now() - 60000, sound: false }],
    };
    const query = {
      find: vi.fn().mockReturnThis(), sort: vi.fn().mockReturnThis(), limit: vi.fn().mockReturnThis(),
      toArray: async () => [row], deleteMany: vi.fn(), deleteOne: vi.fn(),
      updateOne: vi.fn().mockResolvedValue({ matchedCount: 1 }),
    };
    vi.spyOn(mongo, "getMongoDb").mockResolvedValue({ collection: () => query } as unknown as Db);
    vi.spyOn(access, "isAccessCodeStillActive").mockResolvedValue(active);
    const response = await GET(new Request("https://example.org/api/push/dispatch", { headers: { authorization: "Bearer test" } }));
    expect(await response.json()).toEqual({ sent: Number(active), failed: 0 });
    expect(sendNotification).toHaveBeenCalledTimes(Number(active));
    if (!active) expect(query.deleteOne).toHaveBeenCalledTimes(1);
    else expect(query.updateOne).toHaveBeenCalledWith(expect.anything(), { $set: { slots: [], next_at: null } });
  });
});
