import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAccessSession } from "@/lib/server/access-session";
import { cloudAuth } from "@/lib/server/cloud-auth";
import { getMongoDb } from "@/lib/server/mongodb";

export const runtime = "nodejs";

const schema = z.object({
  revision: z.string().uuid().nullable(),
  collections: z.record(z.string().regex(/^[a-zA-Z][a-zA-Z0-9]*$/), z.array(z.object({ id: z.string() }).passthrough())),
}).strict();

type Snapshot = { _id: string; revision: string; collections: z.infer<typeof schema>["collections"] };
const conflict = () => NextResponse.json({ error: "revision_conflict" }, { status: 409 });

async function sync(req: Request) {
  const { session, response } = await requireAccessSession();
  if (response) return response;
  try {
    const auth = await cloudAuth(session.codeId);
    const account = await auth.api.getSession({ headers: req.headers });
    if (!account || req.headers.get("x-planner-account") !== account.user.id) {
      return NextResponse.json({ error: "sign_in_required" }, { status: 401 });
    }
    const owner = session.codeId + ":" + account.user.id;
    const snapshots = (await getMongoDb()).collection<Snapshot>("planner_snapshots");
    if (req.method === "GET") {
      const row = await snapshots.findOne({ _id: owner }, { projection: { _id: 0 } });
      return NextResponse.json(row ?? { revision: null, collections: {} }, { headers: { "Cache-Control": "private, no-store" } });
    }
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "invalid_snapshot" }, { status: 400 });
    const revision = randomUUID();
    const record = { _id: owner, revision, collections: parsed.data.collections };
    if (parsed.data.revision === null) {
      await snapshots.insertOne(record);
    } else {
      const result = await snapshots.replaceOne({ _id: owner, revision: parsed.data.revision }, record);
      if (!result.matchedCount) return conflict();
    }
    return NextResponse.json({ revision });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return conflict();
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
export { sync as GET, sync as PUT };

// Older clients must retain their queue until they use revision-checked writes.
export async function POST() {
  return NextResponse.json({ ok: false, error: "upgrade_required" }, { status: 410 });
}
