import { describe, expect, it } from "vitest";
import { loanStatus, loanTotals } from "./loans";
import type { Entry, Loan } from "./schemas";

const entry = (p: Partial<Entry> & { _id: string }): Entry & { _id: string } => ({
  type: "repayment",
  date: "2026-12-02",
  amount: 0,
  accountId: "hbl",
  toAccountId: null,
  categoryId: null,
  note: "",
  loanId: "l1",
  recurringId: null,
  deletedAt: null,
  ...p,
});
const loan = (p: Partial<Loan> & { _id: string }): Loan & { _id: string } => ({ person: "Ali", direction: "lent", amount: 10_000, date: "2026-12-01", accountId: "hbl", note: "", deletedAt: null, ...p });

describe("loans", () => {
  it("partial repayments leave the rest owed; full repayment settles", () => {
    const es = [entry({ _id: "r1", amount: 4_000 })];
    expect(loanStatus({ amount: 10_000 }, "l1", es)).toEqual({ repaid: 4_000, remaining: 6_000, settled: false });
    es.push(entry({ _id: "r2", amount: 6_000 }));
    expect(loanStatus({ amount: 10_000 }, "l1", es)).toEqual({ repaid: 10_000, remaining: 0, settled: true });
  });

  it("ignores deleted repayments and other loans", () => {
    const es = [entry({ _id: "r1", amount: 4_000, deletedAt: "2026-12-03T00:00:00Z" }), entry({ _id: "r2", amount: 1_000, loanId: "l2" })];
    expect(loanStatus({ amount: 10_000 }, "l1", es).remaining).toBe(10_000);
  });

  it("totals what is owed each way", () => {
    const loans = [loan({ _id: "l1" }), loan({ _id: "l2", direction: "borrowed", amount: 30_000 }), loan({ _id: "l3", amount: 5_000, deletedAt: "x" })];
    const es = [entry({ _id: "r1", amount: 4_000 }), entry({ _id: "r2", amount: 5_000, loanId: "l2" })];
    expect(loanTotals(loans, es)).toEqual({ owedToYou: 6_000, youOwe: 25_000 });
  });
});
