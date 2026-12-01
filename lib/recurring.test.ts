import { describe, expect, it } from "vitest";
import { dueDate, dueOccurrences, occurrenceId, upcomingThisMonth } from "./recurring";

describe("recurring items", () => {
  const claude = { day: 6, startDate: "2026-12-01", active: true };

  it("posts on its day, not before", () => {
    expect(dueOccurrences(claude, "2026-12-05")).toEqual([]);
    expect(dueOccurrences(claude, "2026-12-06")).toEqual([{ ym: "2026-12", date: "2026-12-06" }]);
  });

  it("opening the app on the 10th posts the missed 6th, dated the 6th", () => {
    expect(dueOccurrences(claude, "2026-12-10")).toEqual([{ ym: "2026-12", date: "2026-12-06" }]);
  });

  it("catches up every missed month once", () => {
    expect(dueOccurrences(claude, "2027-03-07").map((o) => o.date)).toEqual(["2026-12-06", "2027-01-06", "2027-02-06", "2027-03-06"]);
  });

  it("never back-fills before it was created", () => {
    expect(dueOccurrences({ ...claude, startDate: "2026-12-10" }, "2026-12-20")).toEqual([]);
    expect(dueOccurrences({ ...claude, startDate: "2026-12-10" }, "2027-01-06")).toEqual([{ ym: "2027-01", date: "2027-01-06" }]);
  });

  it("a 31st falls on the last day of short months", () => {
    expect(dueDate(31, "2027-02")).toBe("2027-02-28");
    expect(dueDate(31, "2028-02")).toBe("2028-02-29");
    expect(dueDate(31, "2027-04")).toBe("2027-04-30");
    expect(dueDate(31, "2027-01")).toBe("2027-01-31");
  });

  it("paused items post nothing", () => {
    expect(dueOccurrences({ ...claude, active: false }, "2027-03-07")).toEqual([]);
  });

  it("each month has one fixed id", () => {
    expect(occurrenceId("abc", "2026-12")).toBe("rec_abc_2026-12");
  });

  it("knows what is still coming this month", () => {
    expect(upcomingThisMonth(claude, "2026-12-03")).toBe("2026-12-06");
    expect(upcomingThisMonth(claude, "2026-12-06")).toBeNull();
  });
});
