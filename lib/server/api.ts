import { MongoServerError } from "mongodb";
import type { NextRequest } from "next/server";
import { ZodError } from "zod";
import { ConfigError } from "./db";
import { cookieOptions, issueSession, SESSION_COOKIE, SESSION_REFRESH_AFTER, verifySession } from "./session";

/** An error the client should see as-is, with an HTTP status and a stable code. */
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export interface ApiErrorBody {
  error: { code: string; message: string; fields?: Record<string, string>; [k: string]: unknown };
}

function errorResponse(e: unknown): Response {
  if (e instanceof HttpError) {
    return Response.json({ error: { code: e.code, message: e.message, ...e.extra } } satisfies ApiErrorBody, {
      status: e.status,
    });
  }
  if (e instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const i of e.issues) fields[i.path.join(".") || "_"] ??= i.message;
    const first = e.issues[0]?.message ?? "Invalid input";
    return Response.json({ error: { code: "invalid", message: first, fields } } satisfies ApiErrorBody, { status: 400 });
  }
  if (e instanceof SyntaxError) {
    return Response.json({ error: { code: "bad_json", message: "Request body is not valid JSON" } }, { status: 400 });
  }
  if (e instanceof ConfigError) {
    console.error(e);
    return Response.json({ error: { code: "not_configured", message: "The server is missing its database settings" } }, { status: 500 });
  }
  const name = (e as { name?: string })?.name ?? "";
  if (name.startsWith("MongoServerSelection") || name.startsWith("MongoNetwork") || name === "MongoTopologyClosedError") {
    console.error(e);
    return Response.json({ error: { code: "db_unavailable", message: "The database can't be reached right now" } }, { status: 503 });
  }
  if (e instanceof MongoServerError) {
    console.error(e);
    return Response.json({ error: { code: "db_error", message: "The database rejected the request" } }, { status: 500 });
  }
  console.error(e);
  return Response.json({ error: { code: "server_error", message: "Something went wrong on the server" } }, { status: 500 });
}

type Handler<Ctx> = (req: NextRequest, ctx: Ctx) => Promise<unknown>;

/**
 * Wraps every route handler: checks the session cookie (unless `auth: false`), turns thrown
 * errors into consistent JSON, and refreshes the cookie once a day so active devices stay in.
 */
export function route<Ctx = unknown>(fn: Handler<Ctx>, opts: { auth?: boolean } = {}) {
  const needsAuth = opts.auth !== false;
  return async (req: NextRequest, ctx: Ctx): Promise<Response> => {
    try {
      let refresh = false;
      if (needsAuth) {
        const session = verifySession(req.cookies.get(SESSION_COOKIE)?.value);
        if (!session) throw new HttpError(401, "unauthorized", "Unlock the app to continue");
        refresh = Math.floor(Date.now() / 1000) - session.issuedAt > SESSION_REFRESH_AFTER;
      }
      const data = await fn(req, ctx);
      const res = data instanceof Response ? data : Response.json(data ?? { ok: true });
      if (refresh) res.headers.append("Set-Cookie", serializeCookie(SESSION_COOKIE, issueSession(), cookieOptions.maxAge));
      res.headers.set("Cache-Control", "no-store");
      return res;
    } catch (e) {
      const res = errorResponse(e);
      res.headers.set("Cache-Control", "no-store");
      return res;
    }
  };
}

export function serializeCookie(name: string, value: string, maxAge: number): string {
  const parts = [`${name}=${value}`, "Path=/", `Max-Age=${maxAge}`, "HttpOnly", "SameSite=Strict"];
  if (cookieOptions.secure) parts.push("Secure");
  return parts.join("; ");
}

export async function readJson(req: NextRequest): Promise<unknown> {
  const text = await req.text();
  if (text.length > 1_000_000) throw new HttpError(413, "too_large", "Request is too large");
  return text ? JSON.parse(text) : {};
}
