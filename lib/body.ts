import type { BodyLog } from "./schemas";
import { addDays, diffDays, fullDate, weekStart } from "./time";

export const EMPTY_LOG: BodyLog = { waterMl: 0, steps: 0, gym: false, meals: 0, weightKg: null };

/** "3 L", "3.25 L", "2.5 L", "0 L". */
export function litres(ml: number): string {
  const l = Math.round(ml / 10) / 100;
  return `${l.toString()} L`;
}

export const stepsText = (n: number) => n.toLocaleString("en-US");

/** The text copied for the accountability partner. Exact format agreed with the owner. */
export function accountabilityMessage(day: string, log: BodyLog): string {
  return [`${litres(log.waterMl)} Water`, `${stepsText(log.steps)} Steps`, `${log.gym ? "Y" : "N"} Gym`, `${log.meals} Meals`, fullDate(day)].join("\n");
}

/** Gym days in the Monday–Sunday week containing `day`. */
export function gymDaysInWeek(gymDays: Set<string>, day: string): number {
  const mon = weekStart(day);
  let n = 0;
  for (let i = 0; i < 7; i++) if (gymDays.has(addDays(mon, i))) n++;
  return n;
}

/**
 * Consecutive weeks with at least `target` gym days. The running week never breaks the streak:
 * it only adds to it once it has reached the target. Finished weeks are judged once Sunday ends.
 */
export function gymStreak(gymDays: Set<string>, today: string, target: number): { weeks: number; thisWeek: number } {
  const thisWeek = gymDaysInWeek(gymDays, today);
  let weeks = thisWeek >= target ? 1 : 0;
  // Nothing logged before the earliest gym day can count, so stop there.
  const earliest = [...gymDays].sort()[0];
  let mon = addDays(weekStart(today), -7);
  while (earliest && diffDays(mon, weekStart(earliest)) >= 0) {
    if (gymDaysInWeek(gymDays, mon) >= target) weeks++;
    else break;
    mon = addDays(mon, -7);
  }
  return { weeks, thisWeek };
}

/** The last `n` day keys ending with `today`, oldest first. */
export function lastDays(today: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
}
