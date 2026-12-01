"use client";

import { useState } from "react";
import { AddFab } from "@/components/money/bits";
import MoneyGate, { type Money } from "@/components/money/MoneyGate";
import { Bar, Field, Icon, Section, Segmented, Sheet } from "@/components/ui";
import { newId } from "@/lib/client/api";
import { remove, save } from "@/lib/client/data";
import { blankEntry, saveEntry, type LoanDoc } from "@/lib/client/money";
import { toast } from "@/lib/client/toast";
import { loanEntryId, loanStatus, loanTotals } from "@/lib/loans";
import { parseAmount, rupees } from "@/lib/money";
import { fullDate, todayKey } from "@/lib/time";

export default function LoansView() {
  return <MoneyGate>{(m) => <Loans m={m} />}</MoneyGate>;
}

function Loans({ m }: { m: Money }) {
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<LoanDoc | null>(null);
  const totals = loanTotals(m.loans, m.entries);
  const lent = m.loans.filter((l) => l.direction === "lent");
  const borrowed = m.loans.filter((l) => l.direction === "borrowed");

  const list = (loans: LoanDoc[], empty: string) => {
    const sorted = [...loans].sort((a, b) => {
      const sa = loanStatus(a, a._id, m.entries).settled;
      const sb = loanStatus(b, b._id, m.entries).settled;
      return sa === sb ? (a.date < b.date ? 1 : -1) : sa ? 1 : -1;
    });
    if (!sorted.length) return <div className="panel px-5 py-6 text-center text-[14px] text-dim">{empty}</div>;
    return (
      <ul className="space-y-2">
        {sorted.map((l) => {
          const s = loanStatus(l, l._id, m.entries);
          return (
            <li key={l._id}>
              <button type="button" onClick={() => setOpen(l)} className={`panel block w-full px-4 py-3.5 text-left transition-colors hover:border-glow/40 ${s.settled ? "opacity-60" : ""}`}>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-[15.5px] font-semibold">{l.person}</span>
                  <span className={`display text-[19px] ${s.settled ? "text-gold" : ""}`}>{s.settled ? "Settled" : rupees(s.remaining)}</span>
                </span>
                <span className="mt-0.5 block text-[12.5px] text-dim">
                  {rupees(l.amount)} on {fullDate(l.date)} · {m.allAccounts[l.accountId]?.name ?? "?"}
                  {s.repaid > 0 && !s.settled ? ` · ${rupees(s.repaid)} back` : ""}
                </span>
                {!s.settled && s.repaid > 0 && (
                  <span className="mt-2 block">
                    <Bar value={s.repaid / l.amount} />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <>
      <section className="glass grid grid-cols-2 gap-3 p-5">
        <div>
          <p className="label">Owed to you</p>
          <p className="display mt-1 text-[26px] leading-none text-glow">{rupees(totals.owedToYou)}</p>
        </div>
        <div>
          <p className="label">You owe</p>
          <p className="display mt-1 text-[26px] leading-none">{rupees(totals.youOwe)}</p>
        </div>
      </section>
      <Section title="Owed to you">{list(lent, "Nobody owes you money right now.")}</Section>
      <Section title="You owe">{list(borrowed, "You don't owe anyone right now.")}</Section>
      <div className="h-20" aria-hidden />
      <AddFab onClick={() => setAdding(true)} label="Add loan" />
      {adding && <NewLoanSheet m={m} onClose={() => setAdding(false)} />}
      {open && <LoanSheet key={open._id} loan={m.loanById[open._id] ?? open} m={m} onClose={() => setOpen(null)} />}
    </>
  );
}

function NewLoanSheet({ m, onClose }: { m: Money; onClose: () => void }) {
  const [direction, setDirection] = useState<"lent" | "borrowed">("lent");
  const [person, setPerson] = useState("");
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState(m.accounts.find((a) => a.kind === "spending")?._id ?? m.accounts[0]?._id ?? "");
  const [date, setDate] = useState(todayKey());
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const amt = parseAmount(amount);
    if (!person.trim()) errs.person = "Who is it?";
    if (amt === null) errs.amount = "Enter an amount above zero.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const id = newId();
    // The loan record first, then the money moving out of (lent) or into (borrowed) the account.
    const ok =
      (await save("loans", id, { person: person.trim(), direction, amount: amt!, date, accountId, note: note.trim(), deletedAt: null })) &&
      (await saveEntry(loanEntryId(id), blankEntry({ type: "loan", amount: amt!, date, accountId, loanId: id, note: "" })));
    setBusy(false);
    if (ok) {
      toast(direction === "lent" ? `${person.trim()} owes you ${rupees(amt!)}` : `You owe ${person.trim()} ${rupees(amt!)}`, { tone: "success" });
      onClose();
    }
  }

  return (
    <Sheet open onClose={onClose} title="Add loan">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Segmented
          label="Direction"
          value={direction}
          onChange={setDirection}
          options={[
            { value: "lent", label: "I lent money" },
            { value: "borrowed", label: "I borrowed" },
          ]}
        />
        <Field label={direction === "lent" ? "Lent to" : "Borrowed from"} error={errors.person}>
          {(id) => <input id={id} className="field" maxLength={120} placeholder="Name" value={person} onChange={(e) => setPerson(e.target.value)} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount" error={errors.amount}>
            {(id) => <input id={id} className="field" inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} />}
          </Field>
          <Field label="Date">
            {(id) => <input id={id} type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />}
          </Field>
        </div>
        <Field label={direction === "lent" ? "Paid from" : "Received into"}>
          {(id) => (
            <select id={id} className="field" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              {m.accounts.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Note">
          {(id) => <input id={id} className="field" maxLength={300} placeholder="Optional" value={note} onChange={(e) => setNote(e.target.value)} />}
        </Field>
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Saving…" : "Add loan"}
        </button>
      </form>
    </Sheet>
  );
}

function LoanSheet({ loan, m, onClose }: { loan: LoanDoc; m: Money; onClose: () => void }) {
  const s = loanStatus(loan, loan._id, m.entries);
  const repayments = m.entries.filter((e) => e.type === "repayment" && e.loanId === loan._id).sort((a, b) => (a.date < b.date ? 1 : -1));
  const [amount, setAmount] = useState("");
  const [accountId, setAccountId] = useState(loan.accountId);
  const [date, setDate] = useState(todayKey());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function repay(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseAmount(amount);
    if (amt === null) return setError("Enter an amount above zero.");
    if (Math.round(amt * 100) > Math.round(s.remaining * 100)) return setError(`That's more than the ${rupees(s.remaining)} still owed.`);
    setError(null);
    setBusy(true);
    const ok = await saveEntry(newId(), blankEntry({ type: "repayment", amount: amt, date, accountId, loanId: loan._id, note: "" }));
    setBusy(false);
    if (ok) {
      setAmount("");
      toast(Math.round(amt * 100) === Math.round(s.remaining * 100) ? "Loan settled" : `${rupees(amt)} repaid`, { tone: "success" });
    }
  }

  function deleteLoan() {
    void save("loans", loan._id, { person: loan.person, direction: loan.direction, amount: loan.amount, date: loan.date, accountId: loan.accountId, note: loan.note, deletedAt: new Date().toISOString() });
    for (const e of m.entries.filter((x) => x.loanId === loan._id)) void remove("entries", e._id, { undo: false });
    toast(`Loan with ${loan.person} deleted`);
    onClose();
  }

  return (
    <Sheet open onClose={onClose} title={loan.person}>
      <p className="text-[14px] text-dim">
        {loan.direction === "lent" ? "You lent" : "You borrowed"} {rupees(loan.amount)} on {fullDate(loan.date)}
        {loan.note ? `: ${loan.note}` : "."}
      </p>
      <div className="panel mt-4 grid grid-cols-2 gap-3 p-4">
        <div>
          <p className="label">{loan.direction === "lent" ? "Paid back" : "You've paid"}</p>
          <p className="display text-[22px]">{rupees(s.repaid)}</p>
        </div>
        <div>
          <p className="label">Still owed</p>
          <p className={`display text-[22px] ${s.settled ? "text-gold" : ""}`}>{s.settled ? "Settled" : rupees(s.remaining)}</p>
        </div>
      </div>

      {!s.settled && (
        <form onSubmit={repay} className="mt-5 space-y-3" noValidate>
          <p className="text-[15px] font-semibold">{loan.direction === "lent" ? "Record money paid back" : "Record a payment you made"}</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount" error={error ?? undefined}>
              {(id) => <input id={id} className="field" inputMode="decimal" placeholder={String(s.remaining)} value={amount} onChange={(e) => setAmount(e.target.value)} />}
            </Field>
            <Field label="Date">
              {(id) => <input id={id} type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />}
            </Field>
          </div>
          <Field label={loan.direction === "lent" ? "Into" : "Paid from"}>
            {(id) => (
              <select id={id} className="field" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                {m.accounts.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <div className="flex gap-2">
            <button type="button" className="btn flex-1" onClick={() => setAmount(String(s.remaining))}>
              All of it
            </button>
            <button type="submit" className="btn btn-primary flex-[2]" disabled={busy}>
              {busy ? "Saving…" : "Record repayment"}
            </button>
          </div>
        </form>
      )}

      {repayments.length > 0 && (
        <div className="mt-6">
          <p className="mb-2 text-[14px] font-semibold">Repayments</p>
          <ul className="panel divide-y divide-ridge">
            {repayments.map((r) => (
              <li key={r._id} className="flex min-h-[52px] items-center gap-3 px-4">
                <span className="flex-1 text-[14px]">
                  {fullDate(r.date)} · {m.allAccounts[r.accountId]?.name}
                </span>
                <span className="display text-[17px]">{rupees(r.amount)}</span>
                <button type="button" className="btn btn-ghost h-9 w-9 min-h-0 px-0 text-faint hover:text-clay" aria-label="Delete repayment" onClick={() => void remove("entries", r._id, { label: "Repayment deleted" })}>
                  <Icon.trash size={16} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button type="button" className="btn btn-danger mt-6 w-full" onClick={deleteLoan}>
        <Icon.trash size={18} /> Delete loan
      </button>
    </Sheet>
  );
}
