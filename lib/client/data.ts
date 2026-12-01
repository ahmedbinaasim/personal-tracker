"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import type { CollectionName, DocOf } from "@/lib/schemas";
import { api, ApiError } from "./api";
import { isOffline } from "./connectivity";
import { toast } from "./toast";

/**
 * A small client cache over the generic data API. Each collection is loaded whole (this is a
 * one-person app, so collections are small), kept in memory, refreshed when the app regains
 * focus, and written optimistically: the screen updates at once, the request retries on its
 * own, and if it finally fails the change is rolled back with a toast that offers Try again.
 */

type AnyDoc = { _id: string; createdAt: string; updatedAt: string } & Record<string, unknown>;
type Fields<C extends CollectionName> = Omit<DocOf<C>, "_id" | "createdAt" | "updatedAt">;

interface State {
  status: "idle" | "loading" | "ready" | "error";
  docs: Record<string, AnyDoc>;
  error: ApiError | null;
  loadedAt: number;
}

const EMPTY: State = { status: "idle", docs: {}, error: null, loadedAt: 0 };
const states = new Map<CollectionName, State>();
const confirmed = new Map<string, AnyDoc | undefined>(); // last server-confirmed version per "coll/id"
const chains = new Map<string, Promise<unknown>>(); // writes to one record go out in order
const pending = new Map<CollectionName, number>();
const listeners = new Map<CollectionName, Set<() => void>>();
const inflight = new Map<CollectionName, Promise<void>>();

const get = (name: CollectionName) => states.get(name) ?? EMPTY;
function set(name: CollectionName, next: State) {
  states.set(name, next);
  listeners.get(name)?.forEach((l) => l());
}

export function load(name: CollectionName, opts: { force?: boolean } = {}): Promise<void> {
  const s = get(name);
  if (!opts.force && (s.status === "loading" || s.status === "ready")) return inflight.get(name) ?? Promise.resolve();
  if (inflight.has(name)) return inflight.get(name)!;
  if (s.status !== "ready") set(name, { ...s, status: "loading", error: null });
  const p = api<{ docs: AnyDoc[] }>("GET", `/api/data/${name}`)
    .then(({ docs }) => {
      // Never clobber a record with a save still in flight.
      const current = get(name).docs;
      const next: Record<string, AnyDoc> = {};
      for (const d of docs) {
        next[d._id] = d;
        confirmed.set(`${name}/${d._id}`, d);
      }
      if (pending.get(name)) for (const [id, d] of Object.entries(current)) if (chains.has(`${name}/${id}`)) next[id] = d;
      set(name, { status: "ready", docs: next, error: null, loadedAt: Date.now() });
    })
    .catch((e: ApiError) => {
      const cur = get(name);
      // Keep showing data we already have; only an empty screen turns into an error screen.
      set(name, cur.status === "ready" ? { ...cur, error: e } : { ...cur, status: "error", error: e });
    })
    .finally(() => inflight.delete(name));
  inflight.set(name, p);
  return p;
}

/** Load several collections in one request; any already loading or loaded are skipped. */
export function loadMany(names: CollectionName[]): Promise<void> {
  const todo = names.filter((n) => get(n).status === "idle" || get(n).status === "error");
  if (!todo.length) return Promise.all(names.map((n) => inflight.get(n) ?? Promise.resolve())).then(() => undefined);
  for (const n of todo) set(n, { ...get(n), status: "loading", error: null });
  const p = api<{ collections: Record<string, AnyDoc[]> }>("GET", `/api/data?names=${todo.join(",")}`)
    .then(({ collections }) => {
      for (const n of todo) {
        const next: Record<string, AnyDoc> = {};
        for (const d of collections[n] ?? []) {
          next[d._id] = d;
          confirmed.set(`${n}/${d._id}`, d);
        }
        set(n, { status: "ready", docs: next, error: null, loadedAt: Date.now() });
      }
    })
    .catch((e: ApiError) => {
      for (const n of todo) set(n, { ...get(n), status: "error", error: e });
    })
    .finally(() => todo.forEach((n) => inflight.delete(n)));
  for (const n of todo) inflight.set(n, p);
  return p;
}

/** Re-fetch loaded collections when the app comes back to the foreground or online. */
let refreshBound = false;
function bindRefresh() {
  if (refreshBound || typeof window === "undefined") return;
  refreshBound = true;
  const refresh = () => {
    for (const [name, s] of states) {
      if (s.status !== "idle" && !pending.get(name) && Date.now() - s.loadedAt > 15_000) void load(name, { force: true });
    }
  };
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && refresh());
  window.addEventListener("jh:reconnect", refresh);
}

export function useCollection<C extends CollectionName>(name: C) {
  const state = useSyncExternalStore(
    useCallback(
      (l: () => void) => {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name)!.add(l);
        return () => listeners.get(name)!.delete(l);
      },
      [name],
    ),
    () => get(name),
    () => EMPTY,
  );
  useEffect(() => {
    bindRefresh();
    void load(name);
  }, [name]);
  const docs = useMemo(() => Object.values(state.docs) as DocOf<C>[], [state.docs]);
  return {
    docs,
    byId: state.docs as Record<string, DocOf<C>>,
    status: state.status,
    error: state.error,
    reload: () => load(name, { force: true }),
  };
}

function strip(doc: AnyDoc): Record<string, unknown> {
  const { _id, createdAt, updatedAt, ...rest } = doc;
  void _id;
  void createdAt;
  void updatedAt;
  return rest;
}

function enqueue<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = chains.get(key) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(fn);
  chains.set(key, next);
  void next.finally(() => {
    if (chains.get(key) === next) chains.delete(key);
  }).catch(() => undefined);
  return next;
}

const bump = (name: CollectionName, d: number) => pending.set(name, (pending.get(name) ?? 0) + d);

/**
 * Save a whole record (create or replace). Returns true when the server accepted it.
 * `silent` suppresses the failure toast when the caller shows the error itself.
 */
export function save<C extends CollectionName>(
  name: C,
  id: string,
  fields: Fields<C>,
  opts: { silent?: boolean } = {},
): Promise<boolean> {
  if (isOffline()) {
    if (!opts.silent) toast("You're offline. This change wasn't saved.", { tone: "error" });
    return Promise.resolve(false);
  }
  const key = `${name}/${id}`;
  const now = new Date().toISOString();
  const s = get(name);
  const before = s.docs[id];
  const optimistic: AnyDoc = { createdAt: before?.createdAt ?? now, ...(fields as Record<string, unknown>), _id: id, updatedAt: now };
  set(name, { ...s, docs: { ...s.docs, [id]: optimistic } });
  bump(name, 1);
  return enqueue(key, () => api<{ doc: AnyDoc }>("PUT", `/api/data/${name}/${id}`, fields))
    .then(({ doc }) => {
      confirmed.set(key, doc);
      const cur = get(name);
      // Only adopt the server copy if no newer local edit happened meanwhile.
      if (cur.docs[id] === optimistic) set(name, { ...cur, docs: { ...cur.docs, [id]: doc } });
      return true;
    })
    .catch((e: ApiError) => {
      const cur = get(name);
      if (cur.docs[id] === optimistic) {
        const back = confirmed.get(key);
        const docs = { ...cur.docs };
        if (back && !(back.deletedAt as string | null | undefined)) docs[id] = back;
        else delete docs[id];
        set(name, { ...cur, docs });
      }
      if (!opts.silent && e.status !== 401) {
        toast(e.code === "offline" ? "Couldn't save: no connection." : e.message, {
          tone: "error",
          action: e.status === null || (e.status ?? 0) >= 500 ? { label: "Try again", run: () => void save(name, id, fields, opts) } : undefined,
        });
      }
      return false;
    })
    .finally(() => bump(name, -1));
}

/** Delete a record, with an Undo toast that restores it. */
export function remove<C extends CollectionName>(name: C, id: string, opts: { label?: string; undo?: boolean } = {}): Promise<boolean> {
  if (isOffline()) {
    toast("You're offline. Nothing was deleted.", { tone: "error" });
    return Promise.resolve(false);
  }
  const key = `${name}/${id}`;
  const s = get(name);
  const before = s.docs[id];
  if (!before) return Promise.resolve(false);
  const docs = { ...s.docs };
  delete docs[id];
  set(name, { ...s, docs });
  bump(name, 1);
  return enqueue(key, () => api("DELETE", `/api/data/${name}/${id}`))
    .then(() => {
      confirmed.delete(key);
      if (opts.undo !== false) {
        toast(`${opts.label ?? "Deleted"}`, {
          action: {
            label: "Undo",
            run: () => {
              const restored = { ...strip(before) };
              if ("deletedAt" in restored) restored.deletedAt = null;
              void save(name, id, restored as Fields<C>);
            },
          },
        });
      }
      return true;
    })
    .catch((e: ApiError) => {
      const cur = get(name);
      set(name, { ...cur, docs: { ...cur.docs, [id]: before } });
      if (e.status !== 401) toast(e.status === null ? "Couldn't delete: no connection." : e.message, { tone: "error" });
      return false;
    })
    .finally(() => bump(name, -1));
}

/** Read a record's editable fields, for "change one field and save the rest". */
export function fieldsOf<C extends CollectionName>(doc: DocOf<C>): Fields<C> {
  return strip(doc as unknown as AnyDoc) as Fields<C>;
}

/** The latest cached copy of a record, including unsaved optimistic edits (for rapid taps). */
export function peek<C extends CollectionName>(name: C, id: string): DocOf<C> | undefined {
  return get(name).docs[id] as DocOf<C> | undefined;
}

/** Test-only reset. */
export function __reset() {
  states.clear();
  confirmed.clear();
  chains.clear();
  pending.clear();
}
