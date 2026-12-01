import { readJson, route } from "@/lib/server/api";
import { collectionName, deleteDoc, parseId, putDoc } from "@/lib/server/collections";

export const dynamic = "force-dynamic";

type Ctx = RouteContext<"/api/data/[collection]/[id]">;

export const PUT = route<Ctx>(async (req, ctx) => {
  const { collection, id } = await ctx.params;
  return { doc: await putDoc(collectionName(collection), parseId(id), await readJson(req)) };
});

export const DELETE = route<Ctx>(async (_req, ctx) => {
  const { collection, id } = await ctx.params;
  return deleteDoc(collectionName(collection), parseId(id));
});
