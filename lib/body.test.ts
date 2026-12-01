import { describe, expect, it } from "vitest";
import { accountabilityMessage, gymDaysInWeek, gymStreak, litres } from "./body";

describe("accountability message", () => {
  it("matches the agreed format exactly", () => {
    expect(accountabilityMessage("2026-12-01", { waterMl: 3250, steps: 10432, gym: true, meals: 2, weightKg: 82.4 })).toBe(
      "3.25 L Water\n10,432 Steps\nY Gym\n2 Meals\n1 Dec 2026",
    );
  });
  it("handles a quiet day", () => {
    expect(accountabilityMessage("2026-01-09", { waterMl: 0, steps: 0, gym: false, meals: 0, weightKg: null })).toBe(
      "0 L Water\n0 Steps\nN Gym\n0 Meals\n9 Jan 2026",
    );
  });
  it("formats litres without trailing zeros", () => {
    expect([3000, 2500, 250, 1750].map(litres)).toEqual(["3 L", "2.5 L", "0.25 L", "1.75 L"]);
  });
});

// 2026-11-30 is a Monday.
const week = (mon: string, days: number[]) => days.map((d) => {
  const [y, m, dd] = mon.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, dd + d)).toISOString().slice(0, 10);
});

describe("gym weeks and streak", () => {
  it("counts gym days Monday to Sunday", () => {
    const g = new Set(week("2026-11-30", [0, 2, 4, 6]));
    expect(gymDaysInWeek(g, "2026-12-03")).toBe(4);
    expect(gymDaysInWeek(g, "2026-12-07")).toBe(0);
  });

  it("streaks consecutive finished weeks that hit the target", () => {
    const g = new Set([...week("2026-11-16", [0, 1, 2, 3]), ...week("2026-11-23", [1, 2, 4, 5, 6])]);
    // Today is Tuesday of the following week with nothing yet: the running week doesn't break it.
    expect(gymStreak(g, "2026-12-01", 4)).toEqual({ weeks: 2, thisWeek: 0 });
  });

  it("a week with one day too few breaks the streak", () => {
    const g = new Set([...week("2026-11-16", [0, 1, 2, 3]), ...week("2026-11-23", [0, 1, 2])]);
    expect(gymStreak(g, "2026-12-01", 4).weeks).toBe(0);
  });

  it("the running week adds once it reaches the target", () => {
    const g = new Set([...week("2026-11-23", [0, 1, 2, 3]), ...week("2026-11-30", [0, 1, 2, 3])]);
    expect(gymStreak(g, "2026-12-03", 4)).toEqual({ weeks: 2, thisWeek: 4 });
  });

  it("five days in a week still counts as one week", () => {
    const g = new Set(week("2026-11-23", [0, 1, 2, 3, 4]));
    expect(gymStreak(g, "2026-12-01", 4).weeks).toBe(1);
  });

  it("is zero with no gym days", () => {
    expect(gymStreak(new Set(), "2026-12-01", 4)).toEqual({ weeks: 0, thisWeek: 0 });
  });
});
