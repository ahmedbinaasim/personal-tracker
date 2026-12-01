"use client";

import { parseGoal } from "@/lib/goals";
import type { DocOf, Goal, GoalSection, Settings } from "@/lib/schemas";
import { ZERO_TO_HERO } from "@/lib/seed/zeroToHero";
import { peek, save } from "./data";
import { updateSettings } from "./settings";

export type GoalDoc = DocOf<"goals">;
export const SEED_GOAL_ID = "zero-to-hero";

/**
 * Ships the Zero to Hero plan once. It is only written when it doesn't exist yet, so a retry can't
 * wipe your ticks, and once seeded it never comes back after you delete it.
 */
let seeding: Promise<void> | null = null;
export function ensureSeedGoal(settings: Settings, existing: Record<string, GoalDoc>): Promise<void> {
  if (settings.goalsSeeded) return Promise.resolve();
  seeding ??= (async () => {
    if (!existing[SEED_GOAL_ID]) {
      const ok = await save("goals", SEED_GOAL_ID, { ...parseGoal(ZERO_TO_HERO), order: 0 }, { silent: true });
      if (!ok) return;
    }
    await updateSettings(settings, { goalsSeeded: true });
  })().finally(() => {
    seeding = null;
  });
  return seeding;
}

/** Apply an edit to a goal's sections and save, always starting from the newest copy. */
export function editGoal(id: string, change: (sections: GoalSection[]) => GoalSection[], patch: Partial<Goal> = {}) {
  const cur = peek("goals", id);
  if (!cur) return Promise.resolve(false);
  return save("goals", id, { title: cur.title, subtitle: cur.subtitle, note: cur.note, order: cur.order, sections: change(cur.sections), ...patch });
}
