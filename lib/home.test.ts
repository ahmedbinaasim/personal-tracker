import { describe, expect, it } from "vitest";
import { homeSnapshot, type HomeData } from "./home";
import { DEFAULT_SETTINGS } from "./schemas";

// 1 Dec 2026, 3:00 PM in Karachi (UTC+5)
const NOW = Date.parse("2026-12-01T15:00:00+05:00");

const empty: HomeData = {
  settings: { ...DEFAULT_SETTINGS },
  bodyLogs: [],
  routineDays: [],
  accounts: [],
  entries: [],
  loans: [],
  recurring: [],
  goals: [],
  reading: [],
  fasts: [],
  focusSessions: [],
};

describe("home snapshot", () => {
  it("a brand-new account has nothing set up and no live timer", () => {
    const s = homeSnapshot(empty, NOW);
    expect(s.money).toBeNull();
    expect(s.live).toBeNull();
    expect(s.goals).toBeNull();
    expect(s.body.weight).toBeNull();
    expect(s.routine.done).toBe(0);
    expect(s.routine.next).toEqual({ name: "Work", time: "2:00 PM", now: true });
  });

  it("matches each module's numbers", () => {
    const s = homeSnapshot(
      {
        ...empty,
        settings: { ...DEFAULT_SETTINGS, moneySetupDone: true },
        accounts: [
          { _id: "hbl", name: "HBL", kind: "spending", openingBalance: 100_000, openingDate: "2026-12-01", order: 0, archived: false },
          { _id: "meezan", name: "Meezan", kind: "savings", openingBalance: 500_000, openingDate: "2026-12-01", order: 1, archived: false },
        ],
        entries: [{ _id: "e1", type: "expense", date: "2026-12-01", amount: 1_500, accountId: "hbl", toAccountId: null, categoryId: "food", note: "", loanId: null, recurringId: null, deletedAt: null }],
        recurring: [{ _id: "r1", name: "Rent", amount: 45_000, categoryId: "housing", accountId: "hbl", day: 31, active: true, startDate: "2026-12-01" }],
        bodyLogs: [
          { _id: "2026-11-27", waterMl: 0, steps: 0, gym: false, meals: 0, weightKg: 84.1 },
          { _id: "2026-12-01", waterMl: 2_250, steps: 8_000, gym: true, meals: 2, weightKg: 82.4 },
        ],
        fasts: [{ _id: "f1", start: new Date(NOW - 5 * 3600e3).toISOString(), end: null, goalH: 16 }],
      },
      NOW,
    );
    expect(s.money?.total).toBe(598_500);
    expect(s.money?.upcoming).toEqual([{ name: "Rent", amount: 45_000, date: "2026-12-31" }]);
    expect(s.body).toMatchObject({ waterMl: 2_250, steps: 8_000, gymToday: true, thisWeek: 1 });
    expect(s.body.weight).toEqual({ kg: 82.4, date: "2026-12-01", change: -1.7, since: "2026-11-27" });
    expect(s.live?.kind).toBe("fast");
  });
});
