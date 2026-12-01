/**
 * Date helpers. All "day keys" are YYYY-MM-DD strings in Asia/Karachi, where a
 * day rolls over at `dayStartHour` (default 4 AM) rather than midnight.
 *
 * Pakistan has no DST (fixed UTC+5), so a constant offset is exact and keeps
 * these functions pure and trivially testable.
 */

export const TIME_ZONE = "Asia/Karachi";
const KARACHI_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

const pad = (n: number) => String(n).padStart(2, "0");

function fromUtcDate(d: Date): string {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function toUtcDate(key: string): Date {
  return new Date(`${key}T00:00:00Z`);
}

/** The logical day for an instant, honouring the late-night rollover. */
export function dayKey(nowMs: number, dayStartHour: number): string {
  return fromUtcDate(new Date(nowMs + KARACHI_OFFSET_MS - dayStartHour * 3_600_000));
}

/** Karachi wall-clock "HH:MM" for an instant (used by reminders). */
export function karachiClock(nowMs: number): string {
  const d = new Date(nowMs + KARACHI_OFFSET_MS);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function addDays(key: string, n: number): string {
  return fromUtcDate(new Date(toUtcDate(key).getTime() + n * DAY_MS));
}

export function diffDays(a: string, b: string): number {
  return Math.round((toUtcDate(a).getTime() - toUtcDate(b).getTime()) / DAY_MS);
}

/** Monday = 0 … Sunday = 6. */
export function weekdayIndex(key: string): number {
  return (toUtcDate(key).getUTCDay() + 6) % 7;
}

export function isWeekend(key: string): boolean {
  return weekdayIndex(key) >= 5;
}

export function weekStart(key: string): string {
  return addDays(key, -weekdayIndex(key));
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const WEEKDAY_SHORT = ["M", "T", "W", "T", "F", "S", "S"];

export function longDate(key: string): { weekday: string; rest: string } {
  const d = toUtcDate(key);
  return {
    weekday: WEEKDAYS[weekdayIndex(key)],
    rest: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`,
  };
}

export function shortDate(key: string): string {
  const d = toUtcDate(key);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
}

export function rangeLabel(startKey: string, endKey: string): string {
  return `${shortDate(startKey)} – ${shortDate(endKey)}`;
}

/** The app's day starts at 4 AM: a 2 AM bedtime still belongs to the day before. */
export const DAY_START_HOUR = 4;

export const todayKey = (nowMs = Date.now()) => dayKey(nowMs, DAY_START_HOUR);

/** Minutes since midnight on the Karachi wall clock. */
export function karachiMinutes(nowMs: number): number {
  const d = new Date(nowMs + KARACHI_OFFSET_MS);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

/** "YYYY-MM" of a day key. */
export const monthOf = (key: string) => key.slice(0, 7);

/** "1 Dec 2026". */
export function fullDate(key: string): string {
  const d = toUtcDate(key);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)} ${d.getUTCFullYear()}`;
}

/** Clock time in Karachi, matching the routine's style: "4:34 PM". */
export const clockTime = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" });
