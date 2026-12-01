"use client";

import { useState } from "react";
import { Field, Icon, Segmented, Sheet } from "@/components/ui";
import { newId } from "@/lib/client/api";
import { remove } from "@/lib/client/data";
import { blankEntry, saveEntry, type AccountDoc, type CategoryDoc, type EntryDoc } from "@/lib/client/money";
import { parseAmount, rupees } from "@/lib/money";
import { todayKey } from "@/lib/time";

type Kind = "expense" | "income" | "transfer";

/** Add or edit an expense, income or transfer. Loans and adjustments are edited elsewhere. */
export default function EntrySheet({
  open,
  onClose,
  entry,
  accounts,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  entry?: EntryDoc | null;
  accounts: AccountDoc[];
  categories: CategoryDoc[];
}) {
  if (!open) return null;
  return <Form key={entry?._id ?? "new"} onClose={onClose} entry={entry ?? null} accounts={accounts} categories={categories} />;
}

function Form({ onClose, entry, accounts, categories }: { onClose: () => void; entry: EntryDoc | null; accounts: AccountDoc[]; categories: CategoryDoc[] }) {
  const editable = !entry || entry.type === "expense" || entry.type === "income" || entry.type === "transfer";
  const spending = accounts.find((a) => a.kind === "spending") ?? accounts[0];
  const savings = accounts.find((a) => a.kind === "savings" && a._id !== spending?._id) ?? accounts.find((a) => a._id !== spending?._id);

  const [type, setType] = useState<Kind>((entry?.type as Kind) ?? "expense");
  const [amount, setAmount] = useState(entry ? String(Math.abs(entry.amount)) : "");
  const [accountId, setAccountId] = useState(entry?.accountId ?? spending?._id ?? "");
  const [toAccountId, setToAccountId] = useState(entry?.toAccountId ?? savings?._id ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(entry?.categoryId ?? null);
  const [date, setDate] = useState(entry?.date ?? todayKey());
  const [note, setNote] = useState(entry?.note ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const visibleCats = categories.filter((c) => !c.hidden || c._id === categoryId);
  const title = entry ? (editable ? "Edit entry" : entry.type === "adjustment" ? "Balance adjustment" : "Loan entry") : "Add";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const amt = parseAmount(amount);
    if (amt === null) errs.amount = "Enter an amount above zero, like 1,250 or 99.50.";
    if (!accountId) errs.account = "Choose an account.";
    if (type === "expense" && !categoryId) errs.category = "Choose a category.";
    if (type === "transfer" && (!toAccountId || toAccountId === accountId)) errs.to = "Choose a different account to move money into.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errs.date = "Choose a date.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const ok = await saveEntry(
      entry?._id ?? newId(),
      blankEntry({
        type,
        amount: amt!,
        accountId,
        toAccountId: type === "transfer" ? toAccountId : null,
        categoryId: type === "expense" ? categoryId : null,
        date,
        note: note.trim(),
        recurringId: entry?.recurringId ?? null,
      }),
    );
    setBusy(false);
    if (ok) onClose();
  }

  if (!editable && entry) {
    return (
      <Sheet open onClose={onClose} title={title}>
        <p className="text-[15px]">
          {rupees(entry.amount, { sign: true })} on {accounts.find((a) => a._id === entry.accountId)?.name ?? "an account"}, {entry.date}.
        </p>
        <p className="mt-2 text-[14px] text-dim">{entry.type === "adjustment" ? "Created when the balance was set. Delete it to undo that change." : "Edit loans from the Loans screen."}</p>
        {entry.type === "adjustment" && (
          <button
            type="button"
            className="btn btn-danger mt-5 w-full"
            onClick={() => {
              void remove("entries", entry._id, { label: "Adjustment deleted" });
              onClose();
            }}
          >
            <Icon.trash size={18} /> Delete adjustment
          </button>
        )}
      </Sheet>
    );
  }

  return (
    <Sheet open onClose={onClose} title={title}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Segmented
          label="Kind of entry"
          value={type}
          onChange={(v) => setType(v)}
          options={[
            { value: "expense", label: "Expense" },
            { value: "income", label: "Income" },
            { value: "transfer", label: "Transfer" },
          ]}
        />
        <Field label="Amount" error={errors.amount}>
          {(id) => (
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[18px] text-dim">Rs</span>
              <input
                id={id}
                className="field display !pl-12 !text-[28px]"
                inputMode="decimal"
                placeholder="0"
                autoComplete="off"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={!!errors.amount}
              />
            </div>
          )}
        </Field>

        {type === "expense" && (
          <div>
            <p className="mb-2 text-[14px] font-medium">Category</p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
              {visibleCats.map((c) => (
                <button key={c._id} type="button" role="radio" aria-checked={categoryId === c._id} className="pill min-h-[40px] px-4 text-[14px]" data-on={categoryId === c._id} onClick={() => setCategoryId(c._id)}>
                  {c.name}
                </button>
              ))}
            </div>
            {errors.category && (
              <p role="alert" className="mt-1.5 text-[13px] text-clay">
                {errors.category}
              </p>
            )}
          </div>
        )}

        <div className={type === "transfer" ? "grid grid-cols-2 gap-3" : ""}>
          <Field label={type === "transfer" ? "From" : type === "income" ? "Into" : "Paid from"} error={errors.account}>
            {(id) => (
              <select id={id} className="field" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                {accounts.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          {type === "transfer" && (
            <Field label="To" error={errors.to}>
              {(id) => (
                <select id={id} className="field" value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
                  {accounts.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              )}
            </Field>
          )}
        </div>

        <div className="grid grid-cols-[1fr_1.3fr] gap-3">
          <Field label="Date" error={errors.date}>
            {(id) => <input id={id} type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />}
          </Field>
          <Field label="Note">
            {(id) => <input id={id} className="field" placeholder={type === "transfer" ? "Savings" : type === "income" ? "Salary" : "What for?"} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />}
          </Field>
        </div>

        <div className="flex gap-2 pt-1">
          {entry && (
            <button
              type="button"
              className="btn btn-danger"
              aria-label="Delete entry"
              onClick={() => {
                void remove("entries", entry._id, { label: "Entry deleted" });
                onClose();
              }}
            >
              <Icon.trash size={18} />
            </button>
          )}
          <button type="submit" className="btn btn-primary flex-1" disabled={busy}>
            {busy ? "Saving…" : entry ? "Save changes" : `Add ${type}`}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
