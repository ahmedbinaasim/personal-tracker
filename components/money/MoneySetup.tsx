"use client";

import { useState } from "react";
import { Field } from "@/components/ui";
import { setupMoney } from "@/lib/client/money";
import type { Settings } from "@/lib/schemas";
import { todayKey } from "@/lib/time";

function parseBalance(t: string): number | null {
  const s = t.replace(/[,\s]/g, "");
  if (s === "") return 0;
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null;
  return Number(s);
}

/** First open of Money: both opening balances and the date they're from. */
export default function MoneySetup({ settings }: { settings: Settings }) {
  const [hbl, setHbl] = useState("");
  const [meezan, setMeezan] = useState("");
  const [date, setDate] = useState(todayKey());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const a = parseBalance(hbl);
    const b = parseBalance(meezan);
    const errs: Record<string, string> = {};
    if (a === null) errs.hbl = "Enter a number, like 125,400.";
    if (b === null) errs.meezan = "Enter a number, like 850,000.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    await setupMoney(settings, a!, b!, date);
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="glass space-y-5 p-5" noValidate>
      <div>
        <p className="display text-[24px] leading-tight">Start with your balances</p>
        <p className="mt-1 text-[14px] text-dim">Enter what each account holds today. Everything you log from here on builds on these.</p>
      </div>
      <Field label="HBL" hint="Spending account" error={errors.hbl}>
        {(id) => <input id={id} className="field display !text-[24px]" inputMode="decimal" placeholder="0" value={hbl} onChange={(e) => setHbl(e.target.value)} aria-invalid={!!errors.hbl} />}
      </Field>
      <Field label="Meezan" hint="Savings account" error={errors.meezan}>
        {(id) => <input id={id} className="field display !text-[24px]" inputMode="decimal" placeholder="0" value={meezan} onChange={(e) => setMeezan(e.target.value)} aria-invalid={!!errors.meezan} />}
      </Field>
      <Field label="Balances as of">
        {(id) => <input id={id} type="date" className="field" value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} />}
      </Field>
      <button type="submit" className="btn btn-primary w-full" disabled={busy}>
        {busy ? "Setting up…" : "Start tracking"}
      </button>
    </form>
  );
}
