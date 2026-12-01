import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic check only: pages without a session cookie go to the lock screen. The cookie is
 * verified for real by every API route, so a forged cookie still gets no data.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has("jh_session")) return NextResponse.next();
  const url = request.nextUrl.clone();
  const next = request.nextUrl.pathname + request.nextUrl.search;
  url.pathname = "/lock";
  url.search = next && next !== "/" ? `?next=${encodeURIComponent(next)}` : "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|lock|_next/static|_next/image|icons|manifest.webmanifest|sw.js|favicon.ico).*)"],
};
