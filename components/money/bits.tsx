"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui";
import type { AccountDoc, CategoryDoc, EntryDoc, LoanDoc } from "@/lib/client/money";
import { rupees } from "@/lib/money";
import { shortDate } from "@/lib/time";

const TABS = [
  { href: "/money", label: "Overview" },
  { href: "/money/ledger", label: "Ledger" },
  { href: "/money/month", label: "Month" },
  { href: "/money/loans", label: "Loans" },
  { href: "/money/recurring", label: "Recurring" },
];

export function MoneyTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Money" className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4">
      {TABS.map((t) => {
        const on = path === t.href;
        return (
          <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} className="pill min-h-[38px] px-4 text-[14px]" data-on={on}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Thumb-reach Add button shared by the money screens. */
export function AddFab({ onClick, label = "Add" }: { onClick: () => void; label?: string }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.6rem+env(safe-area-inset-bottom))] z-30 mx-auto flex w-full max-w-[32rem] justify-end px-4">
      <button type="button" onClick={onClick} className="btn btn-primary pointer-events-auto h-14 rounded-full px-6 text-[16px] shadow-[var(--float-shadow)]">
        <Icon.plus size={20} />
        {label}
      </button>
    </div>
  );
}

export function entryTitle(e: EntryDoc, categories: Record<string, CategoryDoc>, accounts: Record<string, AccountDoc>, loans: Record<string, LoanDoc>): string {
  if (e.note) return e.note;
  switch (e.type) {
    case "expense":
      return categories[e.categoryId ?? ""]?.name ?? "Expense";
    case "income":
      return "Income";
    case "transfer":
      return `To ${accounts[e.toAccountId ?? ""]?.name ?? "account"}`;
    case "adjustment":
      return "Balance set";
    case "loan": {
      const l = loans[e.loanId ?? ""];
      return l ? (l.direction === "lent" ? `Lent to ${l.person}` : `Borrowed from ${l.person}`) : "Loan";
    }
    case "repayment": {
      const l = loans[e.loanId ?? ""];
      return l ? (l.direction === "lent" ? `${l.person} paid back` : `Paid back ${l.person}`) : "Repayment";
    }
  }
}

/** The signed amount as the account sees it: money out is negative. */
export function entrySigned(e: EntryDoc, loans: Record<string, LoanDoc>): number {
  if (e.type === "expense") return -e.amount;
  if (e.type === "income" || e.type === "adjustment") return e.amount;
  if (e.type === "transfer") return -e.amount;
  const l = loans[e.loanId ?? ""];
  const out = l ? (e.type === "loan" ? l.direction === "lent" : l.direction === "borrowed") : true;
  return out ? -e.amount : e.amount;
}

export function EntryRow({
  e,
  categories,
  accounts,
  loans,
  onOpen,
  showDate = false,
}: {
  e: EntryDoc;
  categories: Record<string, CategoryDoc>;
  accounts: Record<string, AccountDoc>;
  loans: Record<string, LoanDoc>;
  onOpen: () => void;
  showDate?: boolean;
}) {
  const signed = entrySigned(e, loans);
  const sub = [
    e.type === "expense" && e.note ? categories[e.categoryId ?? ""]?.name : null,
    e.type === "transfer" ? `${accounts[e.accountId]?.name ?? "?"} → ${accounts[e.toAccountId ?? ""]?.name ?? "?"}` : accounts[e.accountId]?.name,
    e.recurringId ? "Recurring" : null,
    showDate ? shortDate(e.date) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const tone = e.type === "income" || (signed > 0 && e.type !== "adjustment") ? "text-glow" : e.type === "transfer" || e.type === "adjustment" ? "text-dim" : "";
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-phthalo/40">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium">{entryTitle(e, categories, accounts, loans)}</span>
          <span className="block truncate text-[12.5px] text-dim">{sub}</span>
        </span>
        <span className={`display flex-none text-[18px] ${tone}`}>{e.type === "transfer" ? rupees(e.amount) : rupees(signed, { sign: signed > 0 })}</span>
      </button>
    </li>
  );
}
