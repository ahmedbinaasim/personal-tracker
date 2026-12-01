import { createHmac, createHash, timingSafeEqual } from "node:crypto";

/**
 * Stateless session: the cookie holds "v1.<issuedAtSeconds>.<signature>". There is one user,
 * so there is nothing else to store; changing SESSION_SECRET signs every device out.
 */
export const SESSION_COOKIE = "jh_session";
export const SESSION_MAX_AGE = 180 * 24 * 60 * 60; // seconds
/** Re-issue the cookie once a day so an app in regular use never expires. */
export const SESSION_REFRESH_AFTER = 24 * 60 * 60;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET is missing or too short");
  return s;
}

const sign = (payload: string, key: string) => createHmac("sha256", key).update(payload).digest("base64url");

export function issueSession(nowSec = Math.floor(Date.now() / 1000), key = secret()): string {
  const payload = `v1.${nowSec}`;
  return `${payload}.${sign(payload, key)}`;
}

/** Returns the issue time when the cookie is genuine and unexpired, otherwise null. */
export function verifySession(
  value: string | undefined | null,
  nowSec = Math.floor(Date.now() / 1000),
  key = secret(),
): { issuedAt: number } | null {
  if (!value) return null;
  const parts = value.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return null;
  const issuedAt = Number(parts[1]);
  if (!Number.isInteger(issuedAt)) return null;
  const expected = Buffer.from(sign(`${parts[0]}.${parts[1]}`, key));
  const given = Buffer.from(parts[2]);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (issuedAt > nowSec + 60 || nowSec - issuedAt > SESSION_MAX_AGE) return null;
  return { issuedAt };
}

/** Constant-time comparison of the typed token with APP_TOKEN (hashed first so lengths match). */
export function tokenMatches(given: string): boolean {
  const expected = process.env.APP_TOKEN;
  if (!expected) return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
  maxAge: SESSION_MAX_AGE,
};
