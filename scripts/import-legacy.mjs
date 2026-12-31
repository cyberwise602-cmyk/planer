// One-time offline import. Supply private JSON exports outside the repository.
// Validate everything before opening the target. Never overwrite a live database.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { MongoClient } from "mongodb";
import { z } from "zod";

const dir = process.argv[2];
const iso = z.string().transform(value => new Date(value).toISOString());
const hash = value => createHash("sha256").update(value).digest("hex");
const tables = {
  revoked_signed_codes: z.object({
    code_id: z.string().regex(/^[a-f0-9]{10}$/), revoked_at: iso.optional(),
  }).transform(row => ({ _id: row.code_id, revokedAt: new Date(row.revoked_at ?? Date.now()) })),
  access_codes: z.object({
    id: z.uuid(), code: z.string().min(6), code_hash: z.string(), label: z.string(), is_active: z.boolean(),
    max_uses: z.number().int().min(1).max(100), uses_count: z.number().int().nonnegative(),
    used_devices: z.array(z.object({ deviceId: z.string().min(1), activatedAt: iso })),
    expires_at: iso.nullable(), created_at: iso, last_used_at: iso.nullable(),
  }).refine(row => hash(row.code.trim().toUpperCase()) === row.code_hash).transform(row => ({
    _id: row.id, code: row.code, codeHash: row.code_hash, label: row.label, isActive: row.is_active,
    maxUses: row.max_uses, usesCount: Math.max(row.uses_count, row.used_devices.length),
    usedDevices: row.used_devices, expiresAt: row.expires_at, createdAt: row.created_at, lastUsedAt: row.last_used_at,
  })),
  support_requests: z.object({
    id: z.uuid(), email: z.string().nullish(), subject: z.string(), message: z.string(),
    sender_label: z.string().nullish(), access_code_id: z.string().nullish(),
    status: z.enum(["open", "in_progress", "resolved", "closed"]), created_at: iso, updated_at: iso,
  }).transform(row => ({
    _id: row.id, email: row.email ?? null, subject: row.subject, message: row.message, status: row.status,
    senderLabel: row.sender_label ?? null, accessCodeId: row.access_code_id ?? null,
    createdAt: row.created_at, updatedAt: row.updated_at,
  })),
  reminder_push: z.object({
    id: z.string(), revision: z.uuid(), code_id: z.string(), device_id: z.string(), mode: z.string(),
    subscription: z.object({ endpoint: z.url(), keys: z.object({ auth: z.string(), p256dh: z.string() }) }),
    slots: z.array(z.object({ at: z.number(), sound: z.boolean() })),
    next_at: z.coerce.number().nullable(), expires_at: z.coerce.number(),
  }).refine(row => row.id === hash(row.subscription.endpoint)).transform(({ id, mode, ...row }) => ({
    ...row, _id: id, mode: mode === "stateless" ? mode : "mongodb",
  })),
};

async function run() {
  if (!dir || !process.env.MONGODB_URI) throw Error();
  const rows = {};
  for (const [table, schema] of Object.entries(tables)) {
    const raw = await readFile(join(dir, table + ".json"), "utf8").catch(error => {
      if (error.code === "ENOENT" && table !== "revoked_signed_codes") return "[]";
      throw error;
    });
    rows[table] = z.array(schema).parse(JSON.parse(raw));
    if (new Set(rows[table].map(row => row._id)).size !== rows[table].length) throw Error();
    console.log(table, rows[table].length);
  }
  if (new Set(rows.access_codes.map(row => row.codeHash)).size !== rows.access_codes.length) throw Error();
  if (process.argv[3] !== "--apply") {
    console.log("Validated. Add --apply to import into a fresh database.");
    return;
  }
  const client = new MongoClient(process.env.MONGODB_URI.trim(), { serverSelectionTimeoutMS: 6000 });
  try {
    await client.connect();
    const name = process.env.MONGODB_DB?.trim();
    const db = client.db(name || (client.db().databaseName === "test" ? "my2027" : undefined));
    for (const table of [...Object.keys(tables), "user", "planner_snapshots"]) {
      if (await db.collection(table).findOne({}, { projection: { _id: 1 } })) {
        console.error("Import requires a fresh database.");
        throw Error();
      }
    }
    await db.collection("migration_history").insertOne({ _id: "legacy", startedAt: new Date() });
    for (const [table, records] of Object.entries(rows)) {
      if (records.length) await db.collection(table).insertMany(records);
    }
    await db.collection("migration_history").updateOne({ _id: "legacy" }, { $set: { completedAt: new Date() } });
    console.log("Import completed.");
  } finally {
    await client.close();
  }
}

run().catch(() => {
  console.error("Import failed. Check MONGODB_URI, JSON exports and target. Do not deploy a partial import.");
  process.exitCode = 1;
});
