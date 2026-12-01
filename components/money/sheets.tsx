"use client";

import { useState } from "react";
import { Field, Icon, Segmented, Sheet } from "@/components/ui";
import { newId } from "@/lib/client/api";
import { save } from "@/lib/client/data";
import { setBalance, type AccountDoc, type CategoryDoc, type EntryDoc } from "@/lib/client/money";
import { toast } from "@/lib/client/toast";
import { balancePaisa, fromPaisa, parseAmount, rupees } from "@/lib/money";
import { todayKey } from "@/lib/time";

type LoanDirs = Record<string, { direction: "lent" | "borrowed" }>;

function parseSigned(text: string): number | null {
  const neg = text.trim().startsWith("-");
  const v = parseAmount(text.replace(/^\s*-/, ""));
  if (v === null) return text.replace(/[,\s]/g, "") === "0" ? 0 : null;
  return neg ? -v : v;
}

export function SetBalanceSheet({ account, entries, loanDirs, onClose }: { account: AccountDoc | null; entries: EntryDoc[]; loanDirs: LoanDirs; onClose: () => void }) {
  if (!account) return null;
  return <SetBalanceForm key={account._id} account={account} entries={entries} loanDirs={loanDirs} onClose={onClose} />;
}

function SetBalanceForm({ account, entries, loanDirs, onClose }: { account: AccountDoc; entries: EntryDoc[]; loanDirs: LoanDirs; onClose: () => void }) {
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayKey());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const current = fromPaisa(balancePaisa(account, entries, loanDirs, date));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = parseSigned(amount);
    if (v === null) return setError("Enter the balance your bank shows, like 125,400.");
    if (date < account.openingDate) return setError(`Pick a date on or after ${account.openingDate}, when tracking started.`);
    setBusy(true);
    const ok = await setBalance(account, entries, loanDirs, date, v);
    setBusy(false);
    if (ok) {
      toast(`${account.name} set to ${rupees(v)}`, { tone: "success" });
      onClose();
    }
  }

  return (
    <Sheet open onClose={onClose} title={`Set ${account.name} balance`}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <p className="text-[14px] text-dim">
          The app shows {rupees(current)} on that date. Type what your bank says; the difference is saved as an adjustment, so earlier history stays as it is.
        </p>
        <Field label="Real balance" error={error ?? undefined}>
          {(id) => (
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[18px] text-dim">Rs</span>
              <input id={id} className="field display !pl-12 !text-[28px]" inputMode="decimal" placeholder={String(current)} value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={!!error} />
            </div>
          )}
        </Field>
        <Field label="As of">
          {(id) => <input id={id} type="date" className="field" value={date} min={account.openingDate} onChange={(e) => setDate(e.target.value)} />}
        </Field>
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Saving…" : "Set balance"}
        </button>
      </form>
    </Sheet>
  );
}

export function AddAccountSheet({ open, onClose, order }: { open: boolean; onClose: () => void; order: number }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"spending" | "savings" | "other">("spending");
  const [opening, setOpening] = useState("");
  const [date, setDate] = useState(todayKey());
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (!open) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Give the account a name.";
    const v = opening.trim() === "" ? 0 : parseSigned(opening);
    if (v === null) errs.opening = "Enter a number, like 50,000.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const ok = await save("accounts", newId(), { name: name.trim(), kind, openingBalance: v!, openingDate: date, order, archived: false });
    if (ok) {
      toast(`${name.trim()} added`, { tone: "success" });
      setName("");
      setOpening("");
      onClose();
    }
  }

  return (
    <Sheet open onClose={onClose} title="Add account">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Name" error={errors.name}>
          {(id) => <input id={id} className="field" value={name} maxLength={120} placeholder="e.g. Cash" onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Segmented
          label="Kind"
          value={kind}
          onChange={setKind}
          options={[
            { value: "spending", label: "Spending" },
            { value: "savings", label: "Savings" },
            { value: "other", label: "Other" },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Opening balance" error={errors.opening}>
            {(id) => <input id={id} className="field" inputMode="decimal" placeholder="0" value={opening} onChange={(e) => setOpening(e.target.value)} />}
          </Field>
          <Field label="As of">
            {(id) => <input id={id} type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />}
          </Field>
        </div>
        <button type="submit" className="btn btn-primary w-full">
          Add account
        </button>
      </form>
    </Sheet>
  );
}

export function CategoriesSheet({ open, onClose, categories }: { open: boolean; onClose: () => void; categories: CategoryDoc[] }) {
  const [adding, setAdding] = useState("");
  if (!open) return null;

  function rename(c: CategoryDoc, name: string) {
    const n = name.trim();
    if (!n || n === c.name) return;
    if (categories.some((o) => o._id !== c._id && o.name.toLowerCase() === n.toLowerCase())) return toast(`"${n}" already exists.`, { tone: "error" });
    void save("categories", c._id, { name: n, hidden: c.hidden, order: c.order });
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    const n = adding.trim();
    if (!n) return;
    if (categories.some((o) => o.name.toLowerCase() === n.toLowerCase())) return toast(`"${n}" already exists.`, { tone: "error" });
    const ok = await save("categories", newId(), { name: n, hidden: false, order: Math.max(0, ...categories.map((c) => c.order)) + 1 });
    if (ok) setAdding("");
  }

  return (
    <Sheet open onClose={onClose} title="Categories">
      <p className="mb-4 text-[14px] text-dim">Rename by editing a name. Hidden categories leave the picker but stay on past entries.</p>
      <ul className="space-y-2">
        {categories.map((c) => (
          <li key={c._id} className="panel flex items-center gap-2 px-3 py-2">
            <input
              aria-label={`Rename ${c.name}`}
              defaultValue={c.name}
              maxLength={120}
              className={`min-h-[40px] min-w-0 flex-1 rounded-[10px] bg-transparent px-2 text-[15px] outline-none focus:bg-night/60 ${c.hidden ? "text-faint" : ""}`}
              onBlur={(e) => rename(c, e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            />
            <button type="button" className="pill min-h-[36px]" data-on={!c.hidden} aria-pressed={!c.hidden} onClick={() => void save("categories", c._id, { name: c.name, hidden: !c.hidden, order: c.order })}>
              {c.hidden ? "Hidden" : "Shown"}
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-4 flex gap-2">
        <input className="field" placeholder="New category" aria-label="New category" maxLength={120} value={adding} onChange={(e) => setAdding(e.target.value)} />
        <button type="submit" className="btn flex-none" disabled={!adding.trim()}>
          <Icon.plus size={18} /> Add
        </button>
      </form>
    </Sheet>
  );
}
