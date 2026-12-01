import { fromPaisa, toPaisa } from "./money";
import type { Entry, Loan } from "./schemas";

/** The entry that moved the loaned money: one per loan, with a fixed id. */
export const loanEntryId = (loanId: string) => `loan_${loanId}`;

export function loanStatus(loan: Pick<Loan, "amount">, loanId: string, entries: (Entry & { _id: string })[]) {
  const repaidP = entries
    .filter((e) => !e.deletedAt && e.type === "repayment" && e.loanId === loanId)
    .reduce((s, e) => s + toPaisa(e.amount), 0);
  const remainingP = Math.max(0, toPaisa(loan.amount) - repaidP);
  return { repaid: fromPaisa(repaidP), remaining: fromPaisa(remainingP), settled: remainingP === 0 };
}

/** Totals still open in each direction. */
export function loanTotals(loans: (Loan & { _id: string })[], entries: (Entry & { _id: string })[]) {
  let owedToYou = 0;
  let youOwe = 0;
  for (const l of loans) {
    if (l.deletedAt) continue;
    const r = toPaisa(loanStatus(l, l._id, entries).remaining);
    if (l.direction === "lent") owedToYou += r;
    else youOwe += r;
  }
  return { owedToYou: fromPaisa(owedToYou), youOwe: fromPaisa(youOwe) };
}
