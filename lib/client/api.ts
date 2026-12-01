"use client";

import { backoffMs, isRetryable, MAX_RETRIES } from "./retry";
import { reportOffline, reportOnline } from "./connectivity";

export class ApiError extends Error {
  constructor(
    public status: number | null,
    public code: string,
    message: string,
    public details: Record<string, unknown> = {},
  ) {
    super(message);
  }
  get offline() {
    return this.status === null;
  }
}

const TIMEOUT_MS = 12_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function once(method: string, url: string, body?: unknown): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function goToLock() {
  if (typeof window === "undefined" || window.location.pathname === "/lock") return;
  const next = window.location.pathname + window.location.search;
  // A full page load is intended here: the session cookie changed, so the proxy must see it.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/lock?next=${encodeURIComponent(next)}`);
}

/**
 * JSON request with timeouts and up to three retries on network errors and 5xx. Writes are
 * safe to retry because every record id is chosen by the client. A 401 sends the user to the
 * lock screen (unless `handle401` is false, as on the lock screen itself).
 */
export async function api<T>(
  method: "GET" | "PUT" | "POST" | "DELETE",
  url: string,
  body?: unknown,
  opts: { handle401?: boolean; retries?: number } = {},
): Promise<T> {
  const retries = opts.retries ?? MAX_RETRIES;
  let last: ApiError | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleep(backoffMs(attempt));
    let res: Response;
    try {
      res = await once(method, url, body);
    } catch {
      last = new ApiError(null, "offline", "Can't reach the server. Check your connection.");
      reportOffline();
      continue;
    }
    reportOnline();
    if (res.ok) return (await res.json()) as T;
    let payload: { error?: { code?: string; message?: string } & Record<string, unknown> } = {};
    try {
      payload = await res.json();
    } catch {
      /* not JSON (for example a platform error page) */
    }
    const { code = "http_" + res.status, message = `Request failed (${res.status})`, ...details } = payload.error ?? {};
    last = new ApiError(res.status, code, message, details);
    if (res.status === 401 && opts.handle401 !== false) {
      goToLock();
      throw last;
    }
    if (!isRetryable(res.status)) throw last;
  }
  throw last ?? new ApiError(null, "unknown", "Request failed");
}

/** Random id for new records; the server upserts by it, so retries never duplicate. */
export function newId(): string {
  return crypto.randomUUID().replace(/-/g, "");
}
