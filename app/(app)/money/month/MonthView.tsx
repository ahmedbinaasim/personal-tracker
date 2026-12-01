"use client";

import { useState } from "react";
import MoneyGate, { type Money } from "@/components/money/MoneyGate";
import { Bar, Icon, Section } from "@/components/ui";
import { lastMonths, monthName, monthSummary, rupees } from "@/lib/money";
import { monthOf, todayKey } from "@/lib/time";

export default function MonthView() {
  return <MoneyGate>{(m) => <Month m={m} />}</MoneyGate>;
}

function shift(ym: string, n: number): string {
  const [y, mo] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function Month({ m }: { m: Money }) {
  const current = monthOf(todayKey());
  const [ym, setYm] = useState(current);
  const s = monthSummary(m.entries, ym);
  const catName = (id: string) => m.categoryById[id]?.name ?? "Uncategorized";
  const top = s.byCategory[0]?.amount ?? 0;
  const trend = lastMonths(ym, 6).map((x) => ({ ym: x, spent: monthSummary(m.entries, x).spent }));
  const trendMax = Math.max(1, ...trend.map((t) => t.spent));

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <button type="button" className="btn btn-ghost h-11 w-11 min-h-0 px-0" aria-label="Previous month" onClick={() => setYm(shift(ym, -1))}>
          <Icon.left />
        </button>
        <p className="display text-[22px]">{monthName(ym)}</p>
        <button type="button" className="btn btn-ghost h-11 w-11 min-h-0 px-0" aria-label="Next month" disabled={ym >= current} onClick={() => setYm(shift(ym, 1))}>
          <Icon.right />
        </button>
      </div>

      <section className="glass grid grid-cols-3 gap-2 p-5 text-center">
        {[
          ["Spent", s.spent, ""],
          ["Income", s.income, "text-glow"],
          ["Net", s.net, s.net < 0 ? "text-clay" : "text-gold"],
        ].map(([l, v, tone]) => (
          <div key={l as string}>
            <p className="label">{l}</p>
            <p className={`display mt-1 text-[19px] leading-tight ${tone}`}>{rupees(v as number)}</p>
          </div>
        ))}
      </section>

      <Section title="By category">
        {s.byCategory.length === 0 ? (
          <div className="panel px-5 py-7 text-center text-[14px] text-dim">No expenses logged in {monthName(ym)}.</div>
        ) : (
          <ul className="panel space-y-4 p-5">
            {s.byCategory.map((c) => (
              <li key={c.categoryId}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <span className="text-[15px] font-medium">{catName(c.categoryId)}</span>
                  <span className="text-[14px]">
                    {rupees(c.amount)} <span className="text-dim">· {Math.round((c.amount / s.spent) * 100)}%</span>
                  </span>
                </div>
                <Bar value={c.amount / top} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Last 6 months">
        <div className="panel p-5">
          <div className="flex h-[130px] items-end gap-3">
            {trend.map((t) => (
              <button key={t.ym} type="button" onClick={() => setYm(t.ym)} className="flex h-full flex-1 flex-col justify-end" aria-label={`${monthName(t.ym)}: spent ${rupees(t.spent)}`}>
                <span className={`block rounded-t-[6px] transition-[height] duration-500 ${t.ym === ym ? "bg-glow" : "bg-glow/35"}`} style={{ height: `${Math.max(t.spent > 0 ? 3 : 0, (t.spent / trendMax) * 100)}%` }} />
              </button>
            ))}
          </div>
          <div className="mt-2 flex gap-3">
            {trend.map((t) => (
              <span key={t.ym} className={`flex-1 text-center text-[12px] ${t.ym === ym ? "text-ink" : "text-faint"}`}>
                {monthName(t.ym, "short")}
              </span>
            ))}
          </div>
        </div>
      </Section>
    </>
  );
}
