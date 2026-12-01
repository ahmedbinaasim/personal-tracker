import { route, serializeCookie } from "@/lib/server/api";
import { SESSION_COOKIE } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export const POST = route(
  async () => {
    const res = Response.json({ ok: true });
    res.headers.append("Set-Cookie", serializeCookie(SESSION_COOKIE, "", 0));
    return res;
  },
  { auth: false },
);
