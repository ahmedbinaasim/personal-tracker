import { describe, expect, it } from "vitest";
import { backoffMs, isRetryable, MAX_RETRIES } from "./retry";

describe("retry policy", () => {
  it("retries network errors and 5xx", () => {
    for (const s of [null, 500, 502, 503, 504, 408]) expect(isRetryable(s)).toBe(true);
  });

  it("never retries client errors", () => {
    for (const s of [400, 401, 403, 404, 409, 413, 429]) expect(isRetryable(s)).toBe(false);
  });

  it("backs off 0.5 s, 1 s, 2 s plus jitter", () => {
    expect([1, 2, 3].map((a) => backoffMs(a, () => 0))).toEqual([500, 1000, 2000]);
    expect(backoffMs(1, () => 1)).toBe(600);
  });

  it("allows three retries", () => {
    expect(MAX_RETRIES).toBe(3);
  });
});
