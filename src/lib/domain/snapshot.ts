import type { CollectionMap } from "@/context/AppContext";
import type { BaseEntity, CollectionName } from "@/types/models";

export function mergeRows<T extends BaseEntity>(local: T[], remote: T[], previous: T[]) {
  const byId = (rows: T[]) => new Map(rows.map((row) => [row.id, row]));
  const here = byId(local),
    there = byId(remote),
    before = byId(previous);
  const merged: T[] = [];
  for (const id of new Set([...here.keys(), ...there.keys()])) {
    const a = here.get(id),
      b = there.get(id),
      base = before.get(id);
    if (a && b) merged.push(a.updatedAt >= b.updatedAt ? a : b);
    else {
      // A missing record means deletion only after this device has synced it once.
      const row = (a ?? b)!;
      if (!base || base.updatedAt !== row.updatedAt) merged.push(row);
    }
  }
  return merged;
}

export function mergeSnapshot(
  local: CollectionMap,
  remote: Partial<CollectionMap>,
  previous: Partial<CollectionMap>,
) {
  const merged = { ...local };
  for (const key of Object.keys(local) as CollectionName[]) {
    if (!Array.isArray(remote[key])) continue;
    (merged as Record<CollectionName, BaseEntity[]>)[key] = mergeRows<BaseEntity>(
      local[key],
      remote[key]!,
      previous[key] ?? [],
    );
  }
  return merged;
}
