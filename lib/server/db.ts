import { MongoClient, type Db } from "mongodb";

/**
 * One MongoClient per server process. In development Next re-evaluates modules on every edit,
 * so the connection promise lives on globalThis to avoid opening a new pool each time.
 */
const g = globalThis as unknown as { __mongo?: Promise<MongoClient>; __mongoIndexes?: Promise<void> };

export class ConfigError extends Error {}

function connect(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new ConfigError("MONGODB_URI is not set");
  const p = new MongoClient(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
    retryWrites: true,
    retryReads: true,
  }).connect();
  // A failed connection must not be cached, or every later request would fail too.
  p.catch(() => {
    if (g.__mongo === p) g.__mongo = undefined;
  });
  return p;
}

export async function getDb(): Promise<Db> {
  g.__mongo ??= connect();
  const client = await g.__mongo;
  const db = client.db(process.env.MONGODB_DB || "tracker");
  g.__mongoIndexes ??= ensureIndexes(db).catch((e) => {
    g.__mongoIndexes = undefined;
    throw e;
  });
  await g.__mongoIndexes;
  return db;
}

async function ensureIndexes(db: Db) {
  await Promise.all([
    // Failed logins expire on their own after the 15-minute window.
    db.collection("loginAttempts").createIndex({ at: 1 }, { expireAfterSeconds: 15 * 60 }),
    db.collection("loginAttempts").createIndex({ ip: 1, at: -1 }),
    db.collection("entries").createIndex({ date: -1 }),
    db.collection("fasts").createIndex({ start: -1 }),
    db.collection("focusSessions").createIndex({ startedAt: -1 }),
  ]);
}
