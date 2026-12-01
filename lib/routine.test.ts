import { describe, expect, it } from "vitest";
import { BLOCKS, COUNTED, currentBlock, dayProgress, fullDayStreak, nextBlock, routineMinutes, spanLabel } from "./routine";

const all = Object.fromEntries(COUNTED.map((id) => [id, true]));

describe("routine", () => {
  it("counts every block and prayer except gym", () => {
    expect(COUNTED).toContain("zuhr");
    expect(COUNTED).toContain("isha");
    expect(COUNTED).not.toContain("gym");
    expect(COUNTED).toHaveLength(14);
  });

  it("a day with every tick except gym is full", () => {
    expect(dayProgress(all)).toEqual({ done: 14, total: 14, full: true });
    expect(dayProgress({ ...all, gym: false }).full).toBe(true);
    expect(dayProgress({ ...all, asr: false })).toEqual({ done: 13, total: 14, full: false });
  });

  it("streak counts consecutive full days; an unfinished today never breaks it", () => {
    const full = new Set(["2026-11-28", "2026-11-29", "2026-11-30"]);
    expect(fullDayStreak((d) => full.has(d), "2026-12-01")).toBe(3);
    full.add("2026-12-01");
    expect(fullDayStreak((d) => full.has(d), "2026-12-01")).toBe(4);
    full.delete("2026-11-29");
    expect(fullDayStreak((d) => full.has(d), "2026-12-01")).toBe(2);
  });

  it("finds the current and next block, including after midnight", () => {
    expect(currentBlock(routineMinutes(11 * 60))?.id).toBe("study");
    expect(currentBlock(routineMinutes(17 * 60))?.id).toBe("gym");
    expect(currentBlock(routineMinutes(23 * 60 + 30))?.id).toBe("reading");
    expect(currentBlock(routineMinutes(0 * 60 + 30))?.id).toBe("religion"); // 12:30 AM
    expect(currentBlock(routineMinutes(1 * 60 + 30))?.id).toBe("religion"); // last started block
    expect(currentBlock(routineMinutes(4 * 60 + 30))).toBeNull(); // new day, before Fajr
    expect(nextBlock(routineMinutes(4 * 60 + 30))?.id).toBe("fajr");
  });

  it("labels times on a 12-hour clock", () => {
    expect(spanLabel(BLOCKS.find((b) => b.id === "reading")!)).toBe("11:05 PM – 12:05 AM");
    expect(spanLabel(BLOCKS.find((b) => b.id === "sleep")!)).toBe("2:00 AM");
  });
});
