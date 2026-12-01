import { describe, expect, it } from "vitest";
import { issueSession, SESSION_MAX_AGE, verifySession } from "./session";

const KEY = "x".repeat(48);
const NOW = 1_800_000_000;

describe("session cookie", () => {
  it("verifies a freshly issued cookie", () => {
    expect(verifySession(issueSession(NOW, KEY), NOW, KEY)).toEqual({ issuedAt: NOW });
  });

  it("rejects a cookie signed with another secret", () => {
    expect(verifySession(issueSession(NOW, "y".repeat(48)), NOW, KEY)).toBeNull();
  });

  it("rejects a tampered issue time", () => {
    const [v, , sig] = issueSession(NOW, KEY).split(".");
    expect(verifySession(`${v}.${NOW + 999}.${sig}`, NOW, KEY)).toBeNull();
  });

  it("expires after 180 days", () => {
    const c = issueSession(NOW, KEY);
    expect(verifySession(c, NOW + SESSION_MAX_AGE, KEY)).not.toBeNull();
    expect(verifySession(c, NOW + SESSION_MAX_AGE + 1, KEY)).toBeNull();
  });

  it("rejects garbage", () => {
    for (const bad of [undefined, "", "v1", "v2.1.abc", "v1.notanumber.abc"]) {
      expect(verifySession(bad, NOW, KEY)).toBeNull();
    }
  });
});
