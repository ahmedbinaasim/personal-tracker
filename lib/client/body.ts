"use client";

import { EMPTY_LOG } from "@/lib/body";
import type { BodyLog } from "@/lib/schemas";
import { peek, save } from "./data";

/** Change part of a day's Body log, always building on the newest copy so quick taps never lose one. */
export function updateBodyLog(day: string, patch: Partial<BodyLog>) {
  const cur = peek("bodyLogs", day);
  const base: BodyLog = cur ? { waterMl: cur.waterMl, steps: cur.steps, gym: cur.gym, meals: cur.meals, weightKg: cur.weightKg } : EMPTY_LOG;
  return save("bodyLogs", day, { ...base, ...patch });
}
