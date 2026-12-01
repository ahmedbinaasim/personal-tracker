import { describe, expect, it } from "vitest";
import { countLabel, groupReading } from "./reading";
import type { Reading } from "./schemas";

const r = (id: string, p: Partial<Reading>): Reading & { _id: string } => ({ _id: id, title: id, kind: "book", by: "", start: "2026-01-01", end: null, notes: "", ...p });

describe("reading", () => {
  it("puts in-progress first and groups finished entries by year with counts", () => {
    const g = groupReading([
      r("a", { end: "2026-03-01" }),
      r("b", { end: "2027-02-01", kind: "podcast" }),
      r("c", { end: "2027-05-01" }),
      r("d", { start: "2027-06-01" }),
      r("e", { end: "2027-01-10", kind: "podcast" }),
    ]);
    expect(g.current.map((x) => x._id)).toEqual(["d"]);
    expect(g.finished.map((y) => [y.year, y.books, y.podcasts, y.items.map((x) => x._id)])).toEqual([
      ["2027", 1, 2, ["c", "b", "e"]],
      ["2026", 1, 0, ["a"]],
    ]);
  });

  it("labels counts", () => {
    expect(countLabel(14, 9)).toBe("14 books, 9 podcasts");
    expect(countLabel(1, 0)).toBe("1 book");
    expect(countLabel(0, 1)).toBe("1 podcast");
    expect(countLabel(0, 0)).toBe("Nothing yet");
  });
});
