import { z } from "zod";
import { HttpError, readJson, route } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";
import { dueOccurrences, occurrenceId } from "@/lib/recurring";
import { dayKey, recurringSchema, type Entry } from "@/lib/schemas";
import { diffDays, todayKey } from "@/lib/time";

export const dynamic = "force-dynamic";

const body = z.object({ today: dayKey });

/**
 * Posts every recurring expense that has come due. Each occurrence has a fixed id and is inserted
 * only if missing, so calling this from several devices, or again after a retry, never duplicates
 * an expense, and a copy the user deleted (soft-deleted) is never re-created.
 */
export const POST = route(async (req) => {
  const { today } = body.parse(await readJson(req));
  // Trust the device's day (it knows the 4 AM rollover) but not a clock that is far off.
  if (Math.abs(diffDays(today, todayKey())) > 2) throw new HttpError(400, "bad_day", "This device's date looks wrong. Check its clock.");
  const db = await getDb();
  const items = await db.collection<{ _id: string }>("recurring").find({ active: true }).toArray();
  const entries = db.collection<Entry & { _id: string; createdAt: string; updatedAt: string }>("entries");
  let posted = 0;
  for (const raw of items) {
    const parsed = recurringSchema.safeParse(raw);
    if (!parsed.success) continue;
    const r = parsed.data;
    for (const occ of dueOccurrences(r, today)) {
      const now = new Date().toISOString();
      const res = await entries.updateOne(
        { _id: occurrenceId(raw._id, occ.ym) },
        {
          $setOnInsert: {
            type: "expense",
            date: occ.date,
            amount: r.amount,
            accountId: r.accountId,
            toAccountId: null,
            categoryId: r.categoryId,
            note: r.name,
            loanId: null,
            recurringId: raw._id,
            deletedAt: null,
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
      posted += res.upsertedCount;
    }
  }
  return { posted };
});
