import { route } from "@/lib/server/api";

export const dynamic = "force-dynamic";

/** Cheap "am I signed in?" check; the wrapper does the work. */
export const GET = route(async () => ({ ok: true }));
