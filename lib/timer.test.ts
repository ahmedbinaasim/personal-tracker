import { describe, expect, it } from "vitest";
import { clock, duration, fastElapsed, fastProgress, focusedMs, focusRemainingMs, goalReached, parts, pauseFocus, resumeFocus, type FocusTiming } from "./timer";

const H = 3_600_000;
const T0 = Date.parse("2026-12-01T20:00:00+05:00");

describe("fasting time", () => {
  it("measures across midnight and the 4 AM rollover", () => {
    const start = new Date(T0).toISOString(); // 8 PM
    const now = T0 + 9 * H + 30 * 60_000; // 5:30 AM next day
    expect(duration(fastElapsed(start, null, now))).toBe("9h 30m");
  });
  it("uses the end time once ended", () => {
    const start = new Date(T0).toISOString();
    expect(fastElapsed(start, new Date(T0 + 16 * H).toISOString(), T0 + 99 * H)).toBe(16 * H);
  });
  it("progress and goal", () => {
    expect(fastProgress(8 * H, 16)).toBe(0.5);
    expect(fastProgress(20 * H, 16)).toBe(1);
    expect(fastProgress(12 * H, 0)).toBe(0.5);
    expect(goalReached(16 * H, 16)).toBe(true);
    expect(goalReached(16 * H - 1, 16)).toBe(false);
    expect(goalReached(99 * H, 0)).toBe(false);
  });
  it("splits into days, hours, minutes, seconds", () => {
    expect(parts(26 * H + 61_000)).toEqual({ d: 1, h: 2, m: 1, s: 1 });
    expect(duration(26 * H + 5 * 60_000)).toBe("1d 2h 05m");
  });
});

describe("focus time", () => {
  const base: FocusTiming = { durationSec: 3 * 3600, startedAt: new Date(T0).toISOString(), status: "running", pausedAt: null, pausedMs: 0, endedAt: null };

  it("counts down in real time", () => {
    expect(focusRemainingMs(base, T0 + H)).toBe(2 * H);
    expect(clock(focusRemainingMs(base, T0 + H))).toBe("2:00:00");
    expect(clock(59_500)).toBe("01:00");
  });
  it("pauses keep the remaining time exact", () => {
    const paused = pauseFocus(base, T0 + H); // 1 h focused
    expect(focusRemainingMs(paused, T0 + 5 * H)).toBe(2 * H); // still 2 h left after a 4 h pause
    const resumed = resumeFocus(paused, T0 + 5 * H);
    expect(resumed.pausedMs).toBe(4 * H);
    expect(focusRemainingMs(resumed, T0 + 6 * H)).toBe(H);
  });
  it("never exceeds the chosen duration", () => {
    expect(focusedMs(base, T0 + 10 * H)).toBe(3 * H);
    expect(focusRemainingMs(base, T0 + 10 * H)).toBe(0);
  });
});
