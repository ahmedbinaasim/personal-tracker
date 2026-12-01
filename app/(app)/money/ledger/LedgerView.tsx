"use client";

import { useState } from "react";
import { AddFab, EntryRow } from "@/components/money/bits";
import EntrySheet from "@/components/money/EntrySheet";
import MoneyGate, { type Money } from "@/components/money/MoneyGate";
import type { EntryDoc } from "@/lib/client/money";
import { monthName, rupees } from "@/lib/money";
import { fullDate, longDate, monthOf, todayKey } from "@/lib/time";

export default function LedgerView() {
  return <MoneyGate>{(m) => <Ledger m={m} />}</MoneyGate>;
}

function Ledger({ m }: { m: Money }) {
  const [month, setMonth] = useState(monthOf(todayKey()));
  const [account, setAccount] = useState("all");
  const [category, setCategory] = useState("all");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<EntryDoc | null>(null);

  const months = [...new Set([monthOf(todayKey()), ...m.entries.map((e) => monthOf(e.date))])].sort().reverse();
  const catById = Object.fromEntries(m.categories.map((c) => [c._id, c]));
  const filtered = m.entries
    .filter((e) => month === "all" || monthOf(e.date) === month)
    .filter((e) => account === "all" || e.accountId === account || e.toAccountId === account)
    .filter((e) => category === "all" || e.categoryId === category)
    .sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1));
  const byDay = new Map<string, EntryDoc[]>();
  for (const e of filtered) byDay.set(e.date, [...(byDay.get(e.date) ?? []), e]);
  const spent = filtered.filter((e) => e.type === "expense").reduce((s, e) => s + Math.round(e.amount * 100), 0) / 100;

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <select aria-label="Month" className="field col-span-2 !min-h-[44px] !text-[15px]" value={month} onChange={(e) => setMonth(e.target.value)}>
          {months.map((ym) => (
            <option key={ym} value={ym}>
              {monthName(ym)}
            </option>
          ))}
          <option value="all">All time</option>
        </select>
        <select aria-label="Account" className="field !min-h-[44px] !text-[14px]" value={account} onChange={(e) => setAccount(e.target.value)}>
          <option value="all">All accounts</option>
          {m.accounts.map((a) => (
            <option key={a._id} value={a._id}>
              {a.name}
            </option>
          ))}
        </select>
        <select aria-label="Category" className="field !min-h-[44px] !text-[14px]" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All categories</option>
          {m.categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <p className="mt-3 px-1 text-[14px] text-dim">
        {filtered.length} {filtered.length === 1 ? "entry" : "entries"} · spent {rupees(spent)}
      </p>

      {filtered.length === 0 ? (
        <div className="panel mt-4 px-5 py-8 text-center">
          <p className="display text-[19px]">No entries here</p>
          <p className="mt-1 text-[14px] text-dim">Try another month or filter, or tap Add.</p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {[...byDay].map(([day, list]) => {
            const daySpent = list.filter((e) => e.type === "expense").reduce((s, e) => s + Math.round(e.amount * 100), 0) / 100;
            return (
              <section key={day}>
                <div className="mb-1.5 flex items-baseline justify-between px-1">
                  <h2 className="text-[13.5px] font-semibold">
                    {longDate(day).weekday}, {fullDate(day)}
                  </h2>
                  {daySpent > 0 && <span className="text-[13px] text-dim">{rupees(daySpent)}</span>}
                </div>
                <ul className="panel divide-y divide-ridge overflow-hidden">
                  {list.map((e) => (
                    <EntryRow key={e._id} e={e} categories={catById} accounts={m.allAccounts} loans={m.loanById} onOpen={() => setEditing(e)} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
      <div className="h-20" aria-hidden />
      <AddFab onClick={() => setAdding(true)} />
      <EntrySheet open={adding || !!editing} entry={editing} onClose={() => (setAdding(false), setEditing(null))} accounts={m.accounts} categories={m.categories} />
    </>
  );
}
