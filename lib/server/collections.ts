import type { Collection, Db, Document, Filter } from "mongodb";
import { COLLECTIONS, idSchema, isCollection, type CollectionName } from "@/lib/schemas";
import { HttpError } from "./api";
import { getDb } from "./db";

type Stored = Document & { _id: string; createdAt: string; updatedAt: string; deletedAt?: string | null };

export function collectionName(raw: string): CollectionName {
  if (!isCollection(raw)) throw new HttpError(404, "not_found", `Unknown collection "${raw}"`);
  return raw;
}

export function parseId(raw: string): string {
  const r = idSchema.safeParse(raw);
  if (!r.success) throw new HttpError(400, "invalid_id", "Invalid id");
  return r.data;
}

const coll = (db: Db, name: CollectionName) => db.collection<Stored>(name);

export async function listDocs(name: CollectionName, opts: { includeDeleted?: boolean } = {}): Promise<Stored[]> {
  const db = await getDb();
  const filter: Filter<Stored> = COLLECTIONS[name].soft && !opts.includeDeleted ? { deletedAt: null } : {};
  return coll(db, name).find(filter).limit(20_000).toArray();
}

/** Rules that span records, which a per-record schema cannot express. */
async function checkInvariants(c: Collection<Stored>, name: CollectionName, id: string, doc: Record<string, unknown>) {
  if (name === "fasts" && doc.end === null) {
    const other = await c.findOne({ _id: { $ne: id }, end: null });
    if (other) throw new HttpError(409, "fast_running", "A fast is already running. End it before starting another.");
  }
  if (name === "focusSessions" && (doc.status === "running" || doc.status === "paused")) {
    const other = await c.findOne({ _id: { $ne: id }, status: { $in: ["running", "paused"] } });
    if (other) throw new HttpError(409, "focus_running", "A focus session is already running.");
  }
}

/**
 * Create or replace one record. The client picks the id, so a retried request lands on the same
 * record instead of creating a duplicate. Saving a soft-deleted record restores it (Undo).
 */
export async function putDoc(name: CollectionName, id: string, body: unknown): Promise<Stored> {
  const parsed = COLLECTIONS[name].schema.parse(body) as Record<string, unknown>;
  const db = await getDb();
  const c = coll(db, name);
  await checkInvariants(c, name, id, parsed);
  const now = new Date().toISOString();
  const doc = await c.findOneAndUpdate(
    { _id: id },
    { $set: { ...parsed, updatedAt: now }, $setOnInsert: { createdAt: now } },
    { upsert: true, returnDocument: "after" },
  );
  if (!doc) throw new HttpError(500, "server_error", "Save did not return the record");
  return doc;
}

export async function deleteDoc(name: CollectionName, id: string): Promise<{ ok: true; soft: boolean }> {
  const db = await getDb();
  const c = coll(db, name);
  if (COLLECTIONS[name].soft) {
    const now = new Date().toISOString();
    await c.updateOne({ _id: id }, { $set: { deletedAt: now, updatedAt: now } });
    return { ok: true, soft: true };
  }
  await c.deleteOne({ _id: id });
  return { ok: true, soft: false };
}

export async function exportAll(): Promise<Record<string, Stored[]>> {
  const out: Record<string, Stored[]> = {};
  for (const name of Object.keys(COLLECTIONS) as CollectionName[]) out[name] = await listDocs(name, { includeDeleted: true });
  return out;
}
