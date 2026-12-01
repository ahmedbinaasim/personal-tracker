"use client";

import { useState } from "react";
import { AddFab } from "@/components/money/bits";
import MoneyGate, { type Money } from "@/components/money/MoneyGate";
import { Field, Icon, Loaded, Sheet } from "@/components/ui";
import { newId } from "@/lib/client/api";
import { remove, save, useCollection } from "@/lib/client/data";
import { postDueRecurring, type RecurringDoc } from "@/lib/client/money";
import { toast } from "@/lib/client/toast";
import { parseAmount, rupees } from "@/lib/money";
import { dueDate, upcomingThisMonth } from "@/lib/recurring";
import { fullDate, monthOf, todayKey } from "@/lib/time";

const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;

export default function RecurringView() {
  const rec = useCollection("recurring");
  return (
    <MoneyGate>
      {(m) => (
        <Loaded from={[rec]} skeleton={[90, 90, 90]}>
          {() => <Recurring m={m} items={rec.docs} />}
        </Loaded>
      )}
    </MoneyGate>
  );
}

function Recurring({ m, items }: { m: Money; items: RecurringDoc[] }) {
  const [editing, setEditing] = useState<RecurringDoc | "new" | null>(null);
  const today = todayKey();
  const sorted = [...items].sort((a, b) => a.day - b.day || a.name.localeCompare(b.name));
  const monthly = items.filter((r) => r.active).reduce((s, r) => s + Math.round(r.amount * 100), 0) / 100;

  return (
    <>
      <p className="mb-4 px-1 text-[14px] text-dim">
        Each item posts an expense on its day every month, by itself. {items.length > 0 && `Active items add up to ${rupees(monthly)} a month.`}
      </p>
      {sorted.length === 0 ? (
        <div className="panel px-5 py-8 text-center">
          <p className="display text-[19px]">No recurring expenses yet</p>
          <p className="mx-auto mt-1 max-w-[34ch] text-[14px] text-dim">Add subscriptions and bills, like Claude on the 6th, and they&apos;ll appear in your ledger each month.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {sorted.map((r) => {
            const upcoming = upcomingThisMonth(r, today);
            const next = upcoming ?? dueDate(r.day, nextMonthOf(monthOf(today)));
            return (
              <li key={r._id}>
                <button type="button" onClick={() => setEditing(r)} className={`panel flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors hover:border-glow/40 ${r.active ? "" : "opacity-60"}`}>
                  <span className="grid h-12 w-12 flex-none place-items-center rounded-[14px] bg-phthalo text-center leading-none">
                    <span className="display text-[20px]">{r.day}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15.5px] font-semibold">{r.name}</span>
                    <span className="block truncate text-[12.5px] text-dim">
                      {m.categoryById[r.categoryId]?.name ?? "?"} · {m.allAccounts[r.accountId]?.name ?? "?"} · {r.active ? `next ${fullDate(next)}` : "paused"}
                    </span>
                  </span>
                  <span className="display text-[18px]">{rupees(r.amount)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="h-20" aria-hidden />
      <AddFab onClick={() => setEditing("new")} label="Add recurring" />
      {editing && <RecurringSheet key={editing === "new" ? "new" : editing._id} item={editing === "new" ? null : editing} m={m} onClose={() => setEditing(null)} />}
    </>
  );
}

function nextMonthOf(ym: string) {
  const [y, mo] = ym.split("-").map(Number);
  return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, "0")}`;
}

function RecurringSheet({ item, m, onClose }: { item: RecurringDoc | null; m: Money; onClose: () => void }) {
  const spending = m.accounts.find((a) => a.kind === "spending") ?? m.accounts[0];
  const [name, setName] = useState(item?.name ?? "");
  const [amount, setAmount] = useState(item ? String(item.amount) : "");
  const [day, setDay] = useState(String(item?.day ?? Number(todayKey().slice(8, 10))));
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? "");
  const [accountId, setAccountId] = useState(item?.accountId ?? spending?._id ?? "");
  const [active, setActive] = useState(item?.active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const cats = m.categories.filter((c) => !c.hidden || c._id === categoryId);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const amt = parseAmount(amount);
    const d = Number(day);
    if (!name.trim()) errs.name = "Name it, like Claude or Netflix.";
    if (amt === null) errs.amount = "Enter an amount above zero.";
    if (!Number.isInteger(d) || d < 1 || d > 31) errs.day = "A day from 1 to 31.";
    if (!categoryId) errs.category = "Choose a category.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const ok = await save("recurring", item?._id ?? newId(), {
      name: name.trim(),
      amount: amt!,
      day: d,
      categoryId,
      accountId,
      active,
      startDate: item?.startDate ?? todayKey(),
    });
    setBusy(false);
    if (ok) {
      void postDueRecurring({ force: true });
      toast(item ? "Recurring item saved" : `${name.trim()} will post on the ${ordinal(d)} of each month`, { tone: "success" });
      onClose();
    }
  }

  return (
    <Sheet open onClose={onClose} title={item ? "Edit recurring" : "Add recurring"}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field label="Name" error={errors.name}>
          {(id) => <input id={id} className="field" placeholder="Claude" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <div className="grid grid-cols-[1.5fr_1fr] gap-3">
          <Field label="Amount" error={errors.amount}>
            {(id) => <input id={id} className="field" inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} />}
          </Field>
          <Field label="Day of month" error={errors.day} hint="31 = last day">
            {(id) => <input id={id} className="field" inputMode="numeric" value={day} onChange={(e) => setDay(e.target.value)} />}
          </Field>
        </div>
        <div>
          <p className="mb-2 text-[14px] font-medium">Category</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
            {cats.map((c) => (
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
        <Field label="Paid from">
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
        {item && (
          <label className="flex items-center justify-between gap-4">
            <span>
              <span className="block text-[15px] font-medium">Active</span>
              <span className="block text-[13px] text-dim">Paused items stop posting.</span>
            </span>
            <input type="checkbox" className="h-6 w-6 accent-[var(--glow)]" checked={active} onChange={(e) => setActive(e.target.checked)} />
          </label>
        )}
        <div className="flex gap-2">
          {item && (
            <button
              type="button"
              className="btn btn-danger"
              aria-label="Delete recurring item"
              onClick={() => {
                void remove("recurring", item._id, { label: `${item.name} removed. Past entries stay.` });
                onClose();
              }}
            >
              <Icon.trash size={18} />
            </button>
          )}
          <button type="submit" className="btn btn-primary flex-1" disabled={busy}>
            {busy ? "Saving…" : item ? "Save" : "Add recurring"}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
