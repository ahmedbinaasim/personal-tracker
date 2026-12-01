import type { Recurring } from "./schemas";

/**
 * A recurring item posts one expense per month on its day. In a month that is too short, a 31st
 * (or 29th, 30th) falls on the last day. Each occurrence has a fixed id, so posting it twice, from
 * two devices or after a retry, can only ever create it once; and a deleted copy is never re-created.
 */

export function daysInMonth(ym: string): number {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function dueDate(day: number, ym: string): string {
  return `${ym}-${String(Math.min(day, daysInMonth(ym))).padStart(2, "0")}`;
}

function nextMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

export const occurrenceId = (recurringId: string, ym: string) => `rec_${recurringId}_${ym}`;

/** Every occurrence due on or before `today`, starting from the item's start date. */
export function dueOccurrences(r: Pick<Recurring, "day" | "startDate" | "active">, today: string): { ym: string; date: string }[] {
  if (!r.active) return [];
  const out: { ym: string; date: string }[] = [];
  for (let ym = r.startDate.slice(0, 7); ym <= today.slice(0, 7); ym = nextMonth(ym)) {
    const date = dueDate(r.day, ym);
    if (date >= r.startDate && date <= today) out.push({ ym, date });
  }
  return out;
}

/** The occurrence still to come this month, if any (for "Coming up"). */
export function upcomingThisMonth(r: Pick<Recurring, "day" | "startDate" | "active">, today: string): string | null {
  if (!r.active) return null;
  const date = dueDate(r.day, today.slice(0, 7));
  return date > today && date >= r.startDate ? date : null;
}
