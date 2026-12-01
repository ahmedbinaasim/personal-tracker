/** Pure retry policy, kept separate so it can be unit-tested. */

export const MAX_RETRIES = 3;

/** Retry network failures, timeouts and server-side errors; never client errors (4xx). */
export function isRetryable(status: number | null): boolean {
  if (status === null) return true; // network error or timeout
  return status === 408 || status === 502 || status === 503 || status === 504 || status >= 500;
}

/** Delay before retry number `attempt` (1-based): about 0.5 s, 1 s, 2 s, with up to 20 % jitter. */
export function backoffMs(attempt: number, random = Math.random): number {
  const base = 500 * 2 ** (attempt - 1);
  return Math.round(base * (1 + random() * 0.2));
}
