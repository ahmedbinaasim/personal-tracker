import type { Account, Category, Entry, Loan } from "./schemas";
import { monthOf } from "./time";

/**
 * Money maths. Sums are done in whole paisa so floating-point never drifts a balance.
 * An account's balance is its opening balance plus every live entry dated on or after the
 * opening date.
 */

type WithId<T> = T & { _id: string };
export type LoanLite = Pick<Loan, "direction">;

export const toPaisa = (n: number) => Math.round(n * 100);
export const fromPaisa = (p: number) => p / 100;

/** The change (in paisa) an entry makes to each account it touches. */
export function effects(e: Entry, loans: Record<string, LoanLite | undefined>): { accountId: string; delta: number }[] {
  const amt = toPaisa(e.amount);
  switch (e.type) {
    case "expense":
      return [{ accountId: e.accountId, delta: -amt }];
    case "income":
      return [{ accountId: e.accountId, delta: amt }];
    case "adjustment":
      return [{ accountId: e.accountId, delta: amt }];
    case "transfer":
      return e.toAccountId ? [{ accountId: e.accountId, delta: -amt }, { accountId: e.toAccountId, delta: amt }] : [];
    case "loan": {
      const l = e.loanId ? loans[e.loanId] : undefined;
      if (!l) return [];
      return [{ accountId: e.accountId, delta: l.direction === "lent" ? -amt : amt }];
    }
    case "repayment": {
      const l = e.loanId ? loans[e.loanId] : undefined;
      if (!l) return [];
      return [{ accountId: e.accountId, delta: l.direction === "lent" ? amt : -amt }];
    }
  }
}

const live = (e: Entry) => !e.deletedAt;

/** Balance in paisa at the end of `day` (or including everything when `day` is omitted). */
export function balancePaisa(account: WithId<Account>, entries: Entry[], loans: Record<string, LoanLite | undefined>, day?: string): number {
  let total = toPaisa(account.openingBalance);
  for (const e of entries) {
    if (!live(e) || e.date < account.openingDate || (day && e.date > day)) continue;
    for (const fx of effects(e, loans)) if (fx.accountId === account._id) total += fx.delta;
  }
  return total;
}

export function balances(accounts: WithId<Account>[], entries: Entry[], loans: Record<string, LoanLite | undefined>, day?: string): Record<string, number> {
  return Object.fromEntries(accounts.map((a) => [a._id, fromPaisa(balancePaisa(a, entries, loans, day))]));
}

/**
 * Setting an account's real balance on a day: the adjustment (in rupees) that makes the balance at
 * the end of that day equal `target`. Returns 0 when nothing needs to change.
 */
export function overrideAdjustment(account: WithId<Account>, entries: Entry[], loans: Record<string, LoanLite | undefined>, day: string, target: number): number {
  return fromPaisa(toPaisa(target) - balancePaisa(account, entries, loans, day));
}

export interface MonthSummary {
  spent: number;
  income: number;
  net: number;
  byCategory: { categoryId: string; amount: number }[];
}

/** Spending is expenses only; transfers, adjustments and loans are movements, not spending. */
export function monthSummary(entries: Entry[], ym: string): MonthSummary {
  let spent = 0;
  let income = 0;
  const cats = new Map<string, number>();
  for (const e of entries) {
    if (!live(e) || monthOf(e.date) !== ym) continue;
    if (e.type === "expense") {
      spent += toPaisa(e.amount);
      const id = e.categoryId ?? "uncategorized";
      cats.set(id, (cats.get(id) ?? 0) + toPaisa(e.amount));
    } else if (e.type === "income") income += toPaisa(e.amount);
  }
  return {
    spent: fromPaisa(spent),
    income: fromPaisa(income),
    net: fromPaisa(income - spent),
    byCategory: [...cats].map(([categoryId, p]) => ({ categoryId, amount: fromPaisa(p) })).sort((a, b) => b.amount - a.amount),
  };
}

/** "2026-12" → the previous `n` months ending with it, oldest first. */
export function lastMonths(ym: string, n: number): string[] {
  const [y, m] = ym.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (n - 1 - i), 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

export function monthName(ym: string, style: "long" | "short" = "long"): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1));
  return style === "long" ? d.toLocaleString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" });
}

/** "Rs 12,345" or "Rs 1,234.50"; negative as "−Rs 500". */
export function rupees(n: number, opts: { sign?: boolean } = {}): string {
  const abs = Math.abs(n);
  const s = abs.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(abs) ? 0 : 2, maximumFractionDigits: 2 });
  const neg = n < 0 ? "−" : opts.sign && n > 0 ? "+" : "";
  return `${neg}Rs ${s}`;
}

/** Parse what someone types as an amount: "1,250", "1250.5", " 300 ". */
export function parseAmount(text: string): number | null {
  const t = text.replace(/[,\s]/g, "").replace(/^rs\.?/i, "");
  if (!/^\d+(\.\d{0,2})?$/.test(t)) return null;
  const n = Number(t);
  return n > 0 && n < 1e10 ? n : null;
}

/* ---------------- Seed ---------------- */

export const SEED_CATEGORIES: { id: string; name: string; hidden: boolean }[] = [
  "Housing",
  "Transportation",
  "Food",
  "Utilities",
  "Insurance",
  "Healthcare",
  "Savings",
  "Debt",
  "Personal",
  "Entertainment",
  "Misc",
].map((name) => ({ id: name.toLowerCase(), name, hidden: name === "Savings" }));

export const sortCategories = <T extends Category>(cats: T[]) => [...cats].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
