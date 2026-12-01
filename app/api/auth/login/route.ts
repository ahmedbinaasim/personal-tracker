import { z } from "zod";
import { HttpError, readJson, route, serializeCookie } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";
import { cookieOptions, issueSession, SESSION_COOKIE, tokenMatches } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const body = z.object({ token: z.string().min(1, "Enter your token").max(500) });

function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

export const POST = route(
  async (req) => {
    const { token } = body.parse(await readJson(req));
    const ip = clientIp(req);
    const db = await getDb();
    const attempts = db.collection<{ ip: string; at: Date }>("loginAttempts");
    const since = new Date(Date.now() - WINDOW_MS);
    const recent = await attempts.find({ ip, at: { $gt: since } }).sort({ at: 1 }).toArray();
    if (recent.length >= MAX_FAILS) {
      const retryAfter = Math.max(1, Math.ceil((recent[0].at.getTime() + WINDOW_MS - Date.now()) / 1000));
      throw new HttpError(429, "too_many_attempts", "Too many wrong tries. Wait a bit and try again.", { retryAfter });
    }
    if (!tokenMatches(token)) {
      await attempts.insertOne({ ip, at: new Date() });
      const left = MAX_FAILS - recent.length - 1;
      throw new HttpError(401, "wrong_token", "That token didn't work.", { attemptsLeft: left });
    }
    await attempts.deleteMany({ ip });
    const res = Response.json({ ok: true });
    res.headers.append("Set-Cookie", serializeCookie(SESSION_COOKIE, issueSession(), cookieOptions.maxAge));
    return res;
  },
  { auth: false },
);
