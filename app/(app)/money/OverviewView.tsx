"use client";

import Link from "next/link";
import { useState } from "react";
import { AddFab, EntryRow } from "@/components/money/bits";
import EntrySheet from "@/components/money/EntrySheet";
import MoneyGate, { type Money } from "@/components/money/MoneyGate";
import { AddAccountSheet, CategoriesSheet, SetBalanceSheet } from "@/components/money/sheets";
import { Icon, Section } from "@/components/ui";
import type { AccountDoc, EntryDoc } from "@/lib/client/money";
import { loanTotals } from "@/lib/loans";
import { monthSummary, rupees } from "@/lib/money";
import { monthOf, todayKey } from "@/lib/time";

export default function OverviewView() {
  return <MoneyGate>{(m) => <Overview m={m} />}</MoneyGate>;
}

function Overview({ m }: { m: Money }) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<EntryDoc | null>(null);
  const [balanceFor, setBalanceFor] = useState<AccountDoc | null>(null);
  const [newAccount, setNewAccount] = useState(false);
  const [cats, setCats] = useState(false);

  const total = m.accounts.reduce((s, a) => s + (m.balance[a._id] ?? 0), 0);
  const month = monthSummary(m.entries, monthOf(todayKey()));
  const recent = [...m.entries].sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1)).slice(0, 8);
  const catById = Object.fromEntries(m.categories.map((c) => [c._id, c]));
  const loans = loanTotals(m.loans, m.entries);

  return (
    <>
      <section className="glass p-5">
        <p className="label">Total across accounts</p>
        <p className="display mt-1 text-[44px] leading-none">{rupees(total)}</p>
        <p className="mt-3 text-[14px] text-dim">
          This month: spent {rupees(month.spent)}
          {month.income ? `, earned ${rupees(month.income)}` : ""}
        </p>
        {(loans.owedToYou > 0 || loans.youOwe > 0) && (
          <Link href="/money/loans" className="mt-1 block text-[14px] text-dim">
            {loans.owedToYou > 0 && <span className="text-glow">Owed to you {rupees(loans.owedToYou)}</span>}
            {loans.owedToYou > 0 && loans.youOwe > 0 && " · "}
            {loans.youOwe > 0 && <span>You owe {rupees(loans.youOwe)}</span>}
          </Link>
        )}
      </section>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {m.accounts.map((a) => (
          <div key={a._id} className="panel flex flex-col p-4">
            <p className="text-[14px] font-semibold">{a.name}</p>
            <p className="text-[12px] capitalize text-dim">{a.kind}</p>
            <p className={`display mt-3 text-[24px] leading-none ${(m.balance[a._id] ?? 0) < 0 ? "text-clay" : ""}`}>{rupees(m.balance[a._id] ?? 0)}</p>
            <button type="button" className="mt-3 self-start text-[13px] font-semibold text-glow" onClick={() => setBalanceFor(a)}>
              Set balance
            </button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn btn-ghost flex-1 text-[14px] text-dim" onClick={() => setNewAccount(true)}>
          <Icon.plus size={16} /> Add account
        </button>
        <button type="button" className="btn btn-ghost flex-1 text-[14px] text-dim" onClick={() => setCats(true)}>
          Categories
        </button>
      </div>

      <Section title="Recent" right={<Link href="/money/ledger" className="text-[14px] font-medium text-glow">See all</Link>}>
        {recent.length === 0 ? (
          <div className="panel px-5 py-7 text-center">
            <p className="display text-[19px]">Nothing logged yet</p>
            <p className="mt-1 text-[14px] text-dim">Tap Add to log your first expense, income or transfer.</p>
          </div>
        ) : (
          <ul className="panel divide-y divide-ridge overflow-hidden">
            {recent.map((e) => (
              <EntryRow key={e._id} e={e} categories={catById} accounts={m.allAccounts} loans={m.loanById} onOpen={() => setEditing(e)} showDate />
            ))}
          </ul>
        )}
      </Section>
      <div className="h-20" aria-hidden />

      <AddFab onClick={() => setAdding(true)} />
      <EntrySheet open={adding || !!editing} entry={editing} onClose={() => (setAdding(false), setEditing(null))} accounts={m.accounts} categories={m.categories} />
      <SetBalanceSheet account={balanceFor} entries={m.entries} loanDirs={m.loanDirs} onClose={() => setBalanceFor(null)} />
      <AddAccountSheet open={newAccount} onClose={() => setNewAccount(false)} order={m.accounts.length} />
      <CategoriesSheet open={cats} onClose={() => setCats(false)} categories={m.categories} />
    </>
  );
}
