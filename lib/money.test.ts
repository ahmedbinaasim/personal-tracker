import { describe, expect, it } from "vitest";
import { balances, lastMonths, monthSummary, overrideAdjustment, parseAmount, rupees } from "./money";
import type { Account, Entry } from "./schemas";

const acct = (id: string, opening: number, openingDate = "2026-12-01") => ({ _id: id, name: id, kind: "spending", openingBalance: opening, openingDate, order: 0, archived: false }) as Account & { _id: string };
const HBL = acct("hbl", 100_000);
const MZN = acct("meezan", 500_000);
let n = 0;
const e = (p: Partial<Entry>): Entry => ({
  type: "expense",
  date: "2026-12-02",
  amount: 100,
  accountId: "hbl",
  toAccountId: null,
  categoryId: "food",
  note: "",
  loanId: null,
  recurringId: null,
  deletedAt: null,
  ...p,
  ...(p.amount === undefined ? { amount: 100 + n++ * 0 } : {}),
});

describe("balances", () => {
  it("opening balance plus every entry type", () => {
    const entries = [
      e({ amount: 1250.5 }),
      e({ type: "income", amount: 200_000, categoryId: null }),
      e({ type: "transfer", amount: 50_000, toAccountId: "meezan", categoryId: null }),
      e({ type: "adjustment", amount: -0.5, categoryId: null }),
    ];
    expect(balances([HBL, MZN], entries, {})).toEqual({ hbl: 248_749, meezan: 550_000 });
  });

  it("ignores deleted entries and entries before the opening date", () => {
    const entries = [e({ amount: 999, deletedAt: "2026-12-03T00:00:00Z" }), e({ amount: 777, date: "2026-11-30" })];
    expect(balances([HBL], entries, {}).hbl).toBe(100_000);
  });

  it("loans move money out (lent) or in (borrowed); repayments reverse it", () => {
    const loans = { l1: { direction: "lent" as const }, l2: { direction: "borrowed" as const } };
    const entries = [
      e({ type: "loan", amount: 10_000, loanId: "l1", categoryId: null }),
      e({ type: "repayment", amount: 4_000, loanId: "l1", categoryId: null }),
      e({ type: "loan", amount: 30_000, loanId: "l2", categoryId: null }),
      e({ type: "repayment", amount: 5_000, loanId: "l2", categoryId: null }),
    ];
    expect(balances([HBL], entries, loans).hbl).toBe(100_000 - 10_000 + 4_000 + 30_000 - 5_000);
  });

  it("a balance override makes that day's balance exact and leaves later entries alone", () => {
    const entries = [e({ amount: 3_000, date: "2026-12-02" }), e({ amount: 500, date: "2026-12-05" })];
    const adj = overrideAdjustment(HBL, entries, {}, "2026-12-03", 95_000);
    expect(adj).toBe(-2_000);
    const all = [...entries, e({ type: "adjustment", amount: adj, date: "2026-12-03", categoryId: null })];
    expect(balances([HBL], all, {}, "2026-12-03").hbl).toBe(95_000);
    expect(balances([HBL], all, {}).hbl).toBe(94_500);
  });

  it("sums in paisa without float drift", () => {
    const entries = Array.from({ length: 10 }, () => e({ amount: 0.1 }));
    expect(balances([acct("x", 0)], entries.map((x) => ({ ...x, accountId: "x" })), {}).x).toBe(-1);
  });
});

describe("month summary", () => {
  it("counts only expenses as spending, by category", () => {
    const entries = [
      e({ amount: 500, categoryId: "food" }),
      e({ amount: 300, categoryId: "food" }),
      e({ amount: 1_000, categoryId: "personal" }),
      e({ type: "income", amount: 5_000, categoryId: null }),
      e({ type: "transfer", amount: 2_000, toAccountId: "meezan", categoryId: null }),
      e({ amount: 99, date: "2026-11-30" }),
    ];
    expect(monthSummary(entries, "2026-12")).toEqual({
      spent: 1_800,
      income: 5_000,
      net: 3_200,
      byCategory: [
        { categoryId: "personal", amount: 1_000 },
        { categoryId: "food", amount: 800 },
      ],
    });
  });
});

describe("helpers", () => {
  it("lists months across a year boundary", () => {
    expect(lastMonths("2027-02", 4)).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });
  it("formats rupees", () => {
    expect(rupees(12345)).toBe("Rs 12,345");
    expect(rupees(1234.5)).toBe("Rs 1,234.50");
    expect(rupees(-500)).toBe("−Rs 500");
    expect(rupees(500, { sign: true })).toBe("+Rs 500");
  });
  it("parses typed amounts", () => {
    expect(parseAmount("1,250")).toBe(1250);
    expect(parseAmount(" 99.5 ")).toBe(99.5);
    expect(parseAmount("Rs 300")).toBe(300);
    for (const bad of ["", "0", "-5", "1.234", "abc"]) expect(parseAmount(bad)).toBeNull();
  });
});
