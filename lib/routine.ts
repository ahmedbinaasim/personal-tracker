import { addDays } from "./time";

/**
 * The daily routine from the whiteboard. Times are minutes after midnight; anything after
 * midnight continues past 1440 so the night belongs to the same routine day (which runs until 4 AM).
 */

export interface Block {
  id: string;
  name: string;
  start: number;
  end: number | null; // null: a moment, not a span
  prayer?: { id: string; name: string };
  /** Gym is tracked in Body and left out of the day's %. */
  gym?: boolean;
}

const t = (h: number, m = 0) => h * 60 + m;

export const BLOCKS: Block[] = [
  { id: "fajr", name: "Fajr", start: t(5), end: null },
  { id: "wake", name: "Wake", start: t(9), end: null },
  { id: "shower", name: "Shower, breakfast", start: t(9), end: t(10) },
  { id: "study", name: "Study", start: t(10), end: t(14), prayer: { id: "zuhr", name: "Zuhr" } },
  { id: "work1", name: "Work", start: t(14), end: t(16, 30), prayer: { id: "asr", name: "Asr" } },
  { id: "gym", name: "Gym", start: t(16, 30), end: t(18), gym: true },
  { id: "work2", name: "Work", start: t(18), end: t(22, 30), prayer: { id: "maghrib", name: "Maghrib" } },
  { id: "walk", name: "Walk", start: t(22, 30), end: t(23) },
  { id: "reading", name: "Reading", start: t(23, 5), end: t(24, 5), prayer: { id: "isha", name: "Isha" } },
  { id: "religion", name: "Religion, finance", start: t(24, 5), end: t(25) },
  { id: "sleep", name: "Sleep", start: t(26), end: null },
];

/** Every tick that counts toward the day's %: each block and each prayer, except gym. */
export const COUNTED: string[] = BLOCKS.flatMap((b) => (b.gym ? [] : [b.id, ...(b.prayer ? [b.prayer.id] : [])]));

export function dayProgress(ticks: Record<string, boolean>): { done: number; total: number; full: boolean } {
  const done = COUNTED.filter((id) => ticks[id]).length;
  return { done, total: COUNTED.length, full: done === COUNTED.length };
}

/** Consecutive full days. Today only adds once it is full; an unfinished today never breaks it. */
export function fullDayStreak(isFull: (day: string) => boolean, today: string, maxDays = 3650): number {
  let n = isFull(today) ? 1 : 0;
  let d = addDays(today, -1);
  for (let i = 0; i < maxDays && isFull(d); i++, d = addDays(d, -1)) n++;
  return n;
}

/** Karachi wall-clock minutes mapped onto the routine day (00:00–03:59 count as 24:00–27:59). */
export const routineMinutes = (wallMinutes: number) => (wallMinutes < 4 * 60 ? wallMinutes + 1440 : wallMinutes);

/** The block happening now: the span containing `m`, else the last block that has started. */
export function currentBlock(m: number): Block | null {
  const inSpan = BLOCKS.filter((b) => b.end !== null && m >= b.start && m < b.end);
  if (inSpan.length) return inSpan[inSpan.length - 1];
  const started = BLOCKS.filter((b) => b.start <= m);
  return started.length ? started[started.length - 1] : null;
}

/** The next block that hasn't started yet. */
export const nextBlock = (m: number): Block | null => BLOCKS.find((b) => b.start > m) ?? null;

export function timeLabel(min: number): string {
  const m = min % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function spanLabel(b: Block): string {
  return b.end === null ? timeLabel(b.start) : `${timeLabel(b.start)} – ${timeLabel(b.end)}`;
}
