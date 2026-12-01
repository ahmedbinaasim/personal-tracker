import { route } from "@/lib/server/api";
import { exportAll } from "@/lib/server/collections";
import { dayKey } from "@/lib/time";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const body = JSON.stringify({ app: "jo-hoga-dekha-jayega", version: 1, exportedAt: new Date().toISOString(), collections: await exportAll() }, null, 2);
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="tracker-export-${dayKey(Date.now(), 4)}.json"`,
    },
  });
});
