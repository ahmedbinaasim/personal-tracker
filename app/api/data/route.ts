import { HttpError, route } from "@/lib/server/api";
import { collectionName, listDocs } from "@/lib/server/collections";

export const dynamic = "force-dynamic";

/** Several collections in one request (Home uses this): GET /api/data?names=a,b,c */
export const GET = route(async (req) => {
  const names = (req.nextUrl.searchParams.get("names") ?? "").split(",").filter(Boolean);
  if (names.length === 0 || names.length > 20) throw new HttpError(400, "invalid", "Ask for between 1 and 20 collections");
  const valid = names.map(collectionName);
  const lists = await Promise.all(valid.map((n) => listDocs(n)));
  return { collections: Object.fromEntries(valid.map((n, i) => [n, lists[i]])) };
});
