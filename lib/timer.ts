import { todayKey } from "./time";

/** Time maths shared by fasting and focus. Pure, so it can be tested without a clock. */

export interface Parts {
  d: number;
  h: number;
  m: number;
  s: number;
}

export function parts(ms: number): Parts {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "16h 05m", "1d 2h 05m", "0h 00m". */
export function duration(ms: number): string {
  const p = parts(ms);
  return `${p.d ? `${p.d}d ` : ""}${p.h}h ${pad(p.m)}m`;
}

/** "2:59:59" or "45:00" for a countdown. */
export function clock(ms: number): string {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/* ---------------- Fasting ---------------- */

export function fastElapsed(startIso: string, endIso: string | null, now: number): number {
  return Math.max(0, (endIso ? Date.parse(endIso) : now) - Date.parse(startIso));
}

/** Progress toward the goal (0..1). With no goal the ring fills over a full day. */
export function fastProgress(elapsedMs: number, goalH: number): number {
  const target = (goalH || 24) * 3_600_000;
  return Math.min(1, elapsedMs / target);
}

export const goalReached = (elapsedMs: number, goalH: number) => goalH > 0 && elapsedMs >= goalH * 3_600_000;

/* ---------------- Focus ---------------- */

export interface FocusTiming {
  durationSec: number;
  startedAt: string;
  status: "running" | "paused" | "done" | "stopped";
  pausedAt: string | null;
  pausedMs: number;
  endedAt: string | null;
}

/** Milliseconds actually spent focusing so far (pauses excluded). */
export function focusedMs(f: FocusTiming, now: number): number {
  const end = f.endedAt ? Date.parse(f.endedAt) : f.status === "paused" && f.pausedAt ? Date.parse(f.pausedAt) : now;
  return Math.min(f.durationSec * 1000, Math.max(0, end - Date.parse(f.startedAt) - f.pausedMs));
}

export const focusRemainingMs = (f: FocusTiming, now: number) => Math.max(0, f.durationSec * 1000 - focusedMs(f, now));

/** Pausing records when the pause began; resuming folds that pause into `pausedMs`. */
export function pauseFocus<T extends FocusTiming>(f: T, now: number): T {
  return { ...f, status: "paused", pausedAt: new Date(now).toISOString() };
}
export function resumeFocus<T extends FocusTiming>(f: T, now: number): T {
  const extra = f.pausedAt ? Math.max(0, now - Date.parse(f.pausedAt)) : 0;
  return { ...f, status: "running", pausedAt: null, pausedMs: f.pausedMs + extra };
}

/** Focused time today, including a session that is running right now. */
export function focusToday(sessions: (FocusTiming & { focusedSec: number | null })[], now: number): number {
  const today = todayKey(now);
  return sessions
    .filter((s) => todayKey(Date.parse(s.endedAt ?? s.startedAt)) === today)
    .reduce((sum, s) => sum + (s.endedAt ? (s.focusedSec ?? 0) * 1000 : focusedMs(s, now)), 0);
}
