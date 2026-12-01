import { route } from "@/lib/server/api";
import { collectionName, listDocs } from "@/lib/server/collections";

export const dynamic = "force-dynamic";

export const GET = route<RouteContext<"/api/data/[collection]">>(async (_req, ctx) => {
  const { collection } = await ctx.params;
  return { docs: await listDocs(collectionName(collection)) };
});
