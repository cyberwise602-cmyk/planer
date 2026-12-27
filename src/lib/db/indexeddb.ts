"use client";

import { openDB, type IDBPDatabase } from "idb";
import type { AuditEntry, CollectionName, SyncQueueItem, UserPreferences, UserProfile } from "@/types/models";

const BASE_DB_NAME = "my2027_life_os";
const DB_VERSION = 1;

export interface LocalSnapshot {
  profile: UserProfile | null;
  preferences: UserPreferences | null;
  collections: Partial<Record<CollectionName, unknown[]>>;
  syncQueue: SyncQueueItem[];
  auditLog: AuditEntry[];
}

let activeNamespace: string | null = null;
let openedDbName: string | null = null;
let dbPromise: Promise<IDBPDatabase> | null = null;

function sanitizeNamespace(ns: string): string {
  return ns.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
}

export function getActiveStorageNamespace(): string | null {
  return activeNamespace;
}

export function getActiveDbName(): string {
  if (activeNamespace) {
    return `${BASE_DB_NAME}_${sanitizeNamespace(activeNamespace)}`;
  }
  return BASE_DB_NAME;
}

export function setActiveStorageNamespace(namespace: string | null): void {
  const clean = namespace ? sanitizeNamespace(namespace) : null;
  const nextDbName = clean ? `${BASE_DB_NAME}_${clean}` : BASE_DB_NAME;
  if (activeNamespace === clean && openedDbName === nextDbName) return;

  activeNamespace = clean;
  if (dbPromise) {
    const oldPromise = dbPromise;
    dbPromise = null;
    openedDbName = null;
    oldPromise.then((db) => db.close()).catch(() => {});
  }
}

function getDB() {
  if (typeof window === "undefined") return null;
  const targetDbName = getActiveDbName();
  if (!dbPromise || openedDbName !== targetDbName) {
    if (dbPromise) {
      const old = dbPromise;
      old.then((db) => db.close()).catch(() => {});
    }
    openedDbName = targetDbName;
    dbPromise = openDB(targetDbName, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("kv")) {
          db.createObjectStore("kv");
        }
        if (!db.objectStoreNames.contains("syncQueue")) {
          db.createObjectStore("syncQueue", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("audit")) {
          db.createObjectStore("audit", { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await getDB();
  if (!db) return undefined;
  return (await db.get("kv", key)) as T | undefined;
}

export async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await getDB();
  if (!db) return;
  await db.put("kv", value, key);
}

// A completed welcome must always reload with both the name and the selected palette.
export async function saveWelcome(profile: UserProfile, preferences: UserPreferences) {
  const db = await getDB();
  if (!db) throw new Error("Local storage unavailable");
  const tx = db.transaction("kv", "readwrite");
  await Promise.all([
    tx.store.put(profile, "profile"),
    tx.store.put(preferences, "preferences"),
    tx.done,
  ]);
}

export async function idbDelete(key: string): Promise<void> {
  const db = await getDB();
  if (!db) return;
  await db.delete("kv", key);
}

export async function idbClearAll(): Promise<void> {
  const db = await getDB();
  if (!db) return;
  await db.clear("kv");
  await db.clear("syncQueue");
  await db.clear("audit");
}

export async function idbEnqueueSync(item: SyncQueueItem): Promise<void> {
  const db = await getDB();
  if (!db) return;
  await db.put("syncQueue", item);
}

export async function idbGetSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await getDB();
  if (!db) return [];
  return (await db.getAll("syncQueue")) as SyncQueueItem[];
}

export async function idbRemoveSyncItem(id: string): Promise<void> {
  const db = await getDB();
  if (!db) return;
  await db.delete("syncQueue", id);
}

export async function idbLogAudit(entry: AuditEntry): Promise<void> {
  const db = await getDB();
  if (!db) return;
  await db.put("audit", entry);
}

export async function idbGetAuditLog(): Promise<AuditEntry[]> {
  const db = await getDB();
  if (!db) return [];
  const all = (await db.getAll("audit")) as AuditEntry[];
  return all.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 100);
}
