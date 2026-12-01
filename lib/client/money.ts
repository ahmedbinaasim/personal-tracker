"use client";

import { useMemo } from "react";
import { balances, overrideAdjustment, SEED_CATEGORIES, sortCategories } from "@/lib/money";
import type { DocOf, Entry, Settings } from "@/lib/schemas";
import { todayKey } from "@/lib/time";
import { api, newId } from "./api";
import { load, save, useCollection } from "./data";
import { updateSettings } from "./settings";

export type AccountDoc = DocOf<"accounts">;
export type CategoryDoc = DocOf<"categories">;
export type EntryDoc = DocOf<"entries">;
export type LoanDoc = DocOf<"loans">;
export type RecurringDoc = DocOf<"recurring">;

/** Everything the money screens need, loaded together. */
export function useMoney() {
  const accounts = useCollection("accounts");
  const categories = useCollection("categories");
  const entries = useCollection("entries");
  const loans = useCollection("loans");
  const sources = [accounts, categories, entries, loans];

  const derived = useMemo(() => {
    const accts = [...accounts.docs].filter((a) => !a.archived).sort((a, b) => a.order - b.order);
    const loanDirs = Object.fromEntries(loans.docs.map((l) => [l._id, { direction: l.direction }]));
    return {
      accounts: accts,
      allAccounts: accounts.byId,
      categories: sortCategories(categories.docs),
      categoryById: categories.byId,
      entries: entries.docs,
      loans: loans.docs,
      loanById: loans.byId,
      loanDirs,
      balance: balances(accts, entries.docs, loanDirs),
    };
  }, [accounts.docs, accounts.byId, categories.docs, categories.byId, entries.docs, loans.docs, loans.byId]);

  return { sources, ...derived };
}

export function blankEntry(p: Partial<Entry>): Entry {
  return { type: "expense", date: "", amount: 0, accountId: "", toAccountId: null, categoryId: null, note: "", loanId: null, recurringId: null, deletedAt: null, ...p };
}

export const saveEntry = (id: string, e: Entry) => save("entries", id, e);

/** First run: both accounts with their opening balances, plus the shipped categories. */
export async function setupMoney(settings: Settings, hbl: number, meezan: number, date: string): Promise<boolean> {
  const results = await Promise.all([
    save("accounts", "hbl", { name: "HBL", kind: "spending", openingBalance: hbl, openingDate: date, order: 0, archived: false }),
    save("accounts", "meezan", { name: "Meezan", kind: "savings", openingBalance: meezan, openingDate: date, order: 1, archived: false }),
    ...SEED_CATEGORIES.map((c, i) => save("categories", c.id, { name: c.name, hidden: c.hidden, order: i })),
  ]);
  if (!results.every(Boolean)) return false;
  return updateSettings(settings, { moneySetupDone: true });
}

/** "Set balance": record the difference as an adjustment so history still adds up. */
export function setBalance(account: AccountDoc, entries: EntryDoc[], loanDirs: Record<string, { direction: "lent" | "borrowed" }>, day: string, target: number) {
  const diff = overrideAdjustment(account, entries, loanDirs, day, target);
  if (diff === 0) return Promise.resolve(true);
  return saveEntry(newId(), blankEntry({ type: "adjustment", date: day, amount: diff, accountId: account._id, note: "Balance set" }));
}

/** Post recurring expenses that came due; at most once per day per open app, then refresh. */
let postedFor: string | null = null;
export async function postDueRecurring(opts: { force?: boolean } = {}): Promise<void> {
  const today = todayKey();
  if (postedFor === today && !opts.force) return;
  postedFor = today;
  try {
    const { posted } = await api<{ posted: number }>("POST", "/api/money/post-recurring", { today });
    if (posted > 0) await load("entries", { force: true });
  } catch {
    postedFor = null; // try again on the next screen load
  }
}
