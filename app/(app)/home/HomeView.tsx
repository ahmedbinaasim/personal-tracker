"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import FoxRing from "@/components/fox/FoxRing";
import { Bar, ErrorPanel, Icon, Ring, Skeleton } from "@/components/ui";
import { litres, stepsText } from "@/lib/body";
import { loadMany, useCollection } from "@/lib/client/data";
import { postDueRecurring } from "@/lib/client/money";
import { useSettings } from "@/lib/client/settings";
import { useNow } from "@/lib/client/useToday";
import { homeSnapshot, type HomeData, type HomeSnapshot } from "@/lib/home";
import { rupees } from "@/lib/money";
import type { CollectionName } from "@/lib/schemas";
import { clock, duration } from "@/lib/timer";
import { fullDate, karachiMinutes, longDate, shortDate } from "@/lib/time";

const NAMES: CollectionName[] = ["settings", "bodyLogs", "routineDays", "accounts", "entries", "loans", "recurring", "goals", "reading", "fasts", "focusSessions"];

export default function HomeView() {
  // One request for everything, started before the individual hooks below ask for their data.
  useEffect(() => {
    void loadMany(NAMES);
  }, []);
  const s = useSettings();
  const c = {
    bodyLogs: useCollection("bodyLogs"),
    routineDays: useCollection("routineDays"),
    accounts: useCollection("accounts"),
    entries: useCollection("entries"),
    loans: useCollection("loans"),
    recurring: useCollection("recurring"),
    goals: useCollection("goals"),
    reading: useCollection("reading"),
    fasts: useCollection("fasts"),
    focusSessions: useCollection("focusSessions"),
  };
  const now = useNow(1000);
  const all = [s, ...Object.values(c)];
  const setupDone = s.settings.moneySetupDone;
  useEffect(() => {
    if (setupDone) void postDueRecurring();
  }, [setupDone]);

  const failed = all.find((x) => x.status === "error");
  if (failed) return <ErrorPanel error={failed.error} onRetry={() => all.forEach((x) => x.status === "error" && x.reload())} />;
  if (now === null || all.some((x) => x.status !== "ready")) {
    return (
      <div className="pt-2">
        <div className="skeleton mb-6 h-16 w-64" />
        <Skeleton rows={[150, 170, 150, 110]} />
      </div>
    );
  }
  const data: HomeData = { settings: s.settings, ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.docs])) } as unknown as HomeData;
  return <Home snap={homeSnapshot(data, now)} now={now} />;
}

function greeting(now: number) {
  const h = Math.floor(karachiMinutes(now) / 60);
  if (h >= 4 && h < 12) return "Good morning";
  if (h >= 12 && h < 17) return "Good afternoon";
  if (h >= 17 && h < 22) return "Good evening";
  return "Late night";
}

function Card({ href, title, right, children, glass = false }: { href: string; title: string; right?: ReactNode; children: ReactNode; glass?: boolean }) {
  return (
    <Link href={href} className={`${glass ? "glass" : "panel"} block p-5 transition-colors hover:border-glow/40`}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="display text-[20px]">{title}</h2>
        {right ?? <Icon.right size={18} className="text-faint" />}
      </div>
      {children}
    </Link>
  );
}

function Home({ snap, now }: { snap: HomeSnapshot; now: number }) {
  const r = snap.routine;
  const pct = Math.round((r.done / r.total) * 100);
  return (
    <>
      <header className="pb-5 pt-2">
        <div>
          <p className="label">
            {longDate(snap.today).weekday}, {fullDate(snap.today)}
          </p>
          <h1 className="display text-[36px] leading-[1.02]">{greeting(now)}</h1>
        </div>
      </header>

      {/* Today */}
      <Link href="/routine" className="glass flex items-center gap-5 p-5 transition-colors hover:border-glow/40">
        <Ring size={88} stroke={8} progress={r.done / r.total} tone={r.full ? "gold" : "glow"}>
          <span className={`display text-[22px] ${r.full ? "text-gold" : ""}`}>{pct}%</span>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="label">Today</p>
          {r.next ? (
            <p className="mt-0.5 text-[16px] font-semibold leading-snug">
              {r.next.now ? "Now: " : "Next: "}
              {r.next.name} <span className="font-normal text-dim">· {r.next.time}</span>
            </p>
          ) : (
            <p className="mt-0.5 text-[16px] font-semibold">Routine done for today</p>
          )}
          <p className="mt-1 text-[13.5px] text-dim">
            {r.done} of {r.total} ticked · {snap.focusTodayMs >= 60_000 ? `${duration(snap.focusTodayMs)} focused` : "no focus time yet"}
          </p>
        </div>
      </Link>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Link href="/focus" className="panel flex min-h-[56px] items-center justify-center gap-2 text-[15px] font-semibold transition-colors hover:border-glow/40">
          <Icon.focus size={19} className="text-glow" /> Focus
        </Link>
        <Link href="/fox" className="panel flex min-h-[56px] items-center justify-center gap-2 text-[15px] font-semibold transition-colors hover:border-glow/40">
          <Icon.fox size={19} className="text-glow" /> The Fox
        </Link>
      </div>

      {/* Live */}
      {snap.live && (
        <Link href={snap.live.kind === "focus" ? "/focus" : "/body/fast"} className="glass mt-4 flex items-center gap-4 p-4 !border-glow/40 transition-colors">
          <FoxRing size={108} progress={snap.live.progress} tone={snap.live.kind === "fast" && snap.live.progress >= 1 && snap.live.goalH > 0 ? "gold" : "glow"} />
          <div className="min-w-0 flex-1">
            <p className="label">{snap.live.kind === "focus" ? (snap.live.paused ? "Focus paused" : "Focusing") : "Fasting"}</p>
            <p className="display text-[34px] leading-none">{snap.live.kind === "focus" ? clock(snap.live.remainingMs) : duration(snap.live.elapsedMs)}</p>
            <p className="mt-1 truncate text-[13px] text-dim">{snap.live.kind === "focus" ? snap.live.label || "left in this session" : snap.live.goalH ? `${snap.live.goalH} h goal` : "No goal set"}</p>
          </div>
        </Link>
      )}

      <div className="mt-4 space-y-4">
        {/* Money */}
        {snap.money ? (
          <Card href="/money" title="Money" right={<span className="display text-[20px]">{rupees(snap.money.total)}</span>}>
            <div className="grid grid-cols-2 gap-3">
              {snap.money.accounts.map((a) => (
                <div key={a.id}>
                  <p className="text-[13px] text-dim">{a.name}</p>
                  <p className={`display text-[19px] ${a.balance < 0 ? "text-clay" : ""}`}>{rupees(a.balance)}</p>
                </div>
              ))}
            </div>
            {(snap.money.owedToYou > 0 || snap.money.youOwe > 0) && (
              <p className="mt-3 text-[13.5px] text-dim">
                {snap.money.owedToYou > 0 && <span className="text-glow">Owed to you {rupees(snap.money.owedToYou)}</span>}
                {snap.money.owedToYou > 0 && snap.money.youOwe > 0 && " · "}
                {snap.money.youOwe > 0 && `You owe ${rupees(snap.money.youOwe)}`}
              </p>
            )}
            {snap.money.upcoming.length > 0 && (
              <div className="mt-4 border-t border-ridge pt-3">
                <p className="mb-1.5 text-[13px] font-semibold">Coming up this month</p>
                <ul className="space-y-1">
                  {snap.money.upcoming.slice(0, 4).map((u) => (
                    <li key={u.name + u.date} className="flex justify-between gap-3 text-[13.5px]">
                      <span className="truncate text-dim">
                        {shortDate(u.date)} · {u.name}
                      </span>
                      <span>{rupees(u.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>
        ) : (
          <Card href="/money" title="Money">
            <p className="text-[14px] text-dim">Enter your HBL and Meezan balances to start tracking.</p>
          </Card>
        )}

        {/* Body */}
        <Card href="/body" title="Body">
          <div className="space-y-3">
            <Metric label="Water" value={`${litres(snap.body.waterMl)} of ${litres(snap.body.waterGoalMl)}`} progress={snap.body.waterMl / snap.body.waterGoalMl} />
            <Metric label="Steps" value={`${stepsText(snap.body.steps)} of ${stepsText(snap.body.stepsGoal)}`} progress={snap.body.steps / snap.body.stepsGoal} />
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-ridge pt-3 text-[13.5px]">
            <span className="flex items-center gap-1.5">
              <Icon.flame size={16} className={snap.body.weeks > 0 ? "text-gold" : "text-faint"} />
              Gym {snap.body.thisWeek}/{snap.body.gymTarget} this week · {snap.body.weeks} {snap.body.weeks === 1 ? "week" : "weeks"} streak
            </span>
          </div>
          {snap.body.weight && (
            <p className="mt-2 text-[13.5px] text-dim">
              Weight <span className="text-ink">{snap.body.weight.kg} kg</span>
              {snap.body.weight.change !== null && (
                <span className={snap.body.weight.change < 0 ? "text-gold" : ""}>
                  {" "}
                  ({snap.body.weight.change > 0 ? "+" : ""}
                  {snap.body.weight.change} kg since {shortDate(snap.body.weight.since)})
                </span>
              )}
            </p>
          )}
        </Card>

        {/* Goals */}
        <Card href={snap.goals ? `/goals/${snap.goals.id}` : "/goals"} title="Goals">
          {snap.goals ? (
            <>
              <p className="line-clamp-2 text-[15px] font-semibold leading-snug">{snap.goals.title}</p>
              <div className="mt-3 flex items-center gap-3">
                <div className="flex-1">
                  <Bar value={snap.goals.total ? snap.goals.done / snap.goals.total : 0} tone={snap.goals.total > 0 && snap.goals.done === snap.goals.total ? "gold" : undefined} />
                </div>
                <span className="text-[13.5px] font-semibold">{snap.goals.total ? Math.round((snap.goals.done / snap.goals.total) * 100) : 0}%</span>
              </div>
              {snap.goals.next && <p className="mt-2 line-clamp-2 text-[13.5px] text-dim">Next: {snap.goals.next.step ?? snap.goals.next.item}</p>}
            </>
          ) : (
            <p className="text-[14px] text-dim">Open Goals to add your first plan.</p>
          )}
        </Card>

        {/* Reading */}
        <Card href="/reading" title="Reading">
          {snap.reading.length ? (
            <ul className="space-y-1.5">
              {snap.reading.slice(0, 3).map((b) => (
                <li key={b._id} className="truncate text-[14.5px]">
                  {b.title}
                  {b.by && <span className="text-dim"> · {b.by}</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-dim">Nothing in progress. Add what you&apos;re reading or listening to.</p>
          )}
        </Card>
      </div>
    </>
  );
}

function Metric({ label, value, progress }: { label: string; value: string; progress: number }) {
  const met = progress >= 1;
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-[13.5px]">
        <span className="font-medium">{label}</span>
        <span className={met ? "text-gold" : "text-dim"}>{value}</span>
      </div>
      <Bar value={progress} tone={met ? "gold" : undefined} />
    </div>
  );
}
