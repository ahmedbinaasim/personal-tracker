import { gymStreak } from "./body";
import { nextUp, progress } from "./goals";
import { loanTotals } from "./loans";
import { balances } from "./money";
import { upcomingThisMonth } from "./recurring";
import { BLOCKS, currentBlock, dayProgress, nextBlock, routineMinutes, timeLabel } from "./routine";
import type { Account, BodyLog, Entry, Fast, FocusSession, Goal, Loan, Reading, Recurring, RoutineDay, Settings } from "./schemas";
import { fastElapsed, fastProgress, focusRemainingMs, focusToday } from "./timer";
import { karachiMinutes, todayKey } from "./time";

type D<T> = T & { _id: string; createdAt?: string };

export interface HomeData {
  settings: Settings;
  bodyLogs: D<BodyLog>[];
  routineDays: D<RoutineDay>[];
  accounts: D<Account>[];
  entries: D<Entry>[];
  loans: D<Loan>[];
  recurring: D<Recurring>[];
  goals: D<Goal>[];
  reading: D<Reading>[];
  fasts: D<Fast>[];
  focusSessions: D<FocusSession>[];
}

/** Everything Home shows, worked out in one pure place so the numbers match each module. */
export function homeSnapshot(d: HomeData, now: number) {
  const today = todayKey(now);
  const mins = routineMinutes(karachiMinutes(now));

  /* Today */
  const ticks = d.routineDays.find((r) => r._id === today)?.ticks ?? {};
  const routine = dayProgress(ticks);
  const cur = currentBlock(mins);
  const upcoming = nextBlock(mins);
  const openNow = cur && !(cur.gym ? d.bodyLogs.find((l) => l._id === today)?.gym : ticks[cur.id]) ? cur : null;
  const next = openNow ? { name: openNow.name, time: timeLabel(openNow.start), now: true } : upcoming ? { name: upcoming.name, time: timeLabel(upcoming.start), now: false } : null;

  /* Live timers */
  const fast = d.fasts.find((f) => f.end === null);
  const focus = d.focusSessions.find((f) => f.status === "running" || f.status === "paused");
  const live = focus
    ? { kind: "focus" as const, remainingMs: focusRemainingMs(focus, now), progress: 1 - focusRemainingMs(focus, now) / (focus.durationSec * 1000), label: focus.label, paused: focus.status === "paused" }
    : fast
      ? { kind: "fast" as const, elapsedMs: fastElapsed(fast.start, null, now), progress: fastProgress(fastElapsed(fast.start, null, now), fast.goalH), goalH: fast.goalH }
      : null;

  /* Money */
  const accts = d.accounts.filter((a) => !a.archived).sort((a, b) => a.order - b.order);
  const loanDirs = Object.fromEntries(d.loans.map((l) => [l._id, { direction: l.direction }]));
  const bal = balances(accts, d.entries, loanDirs);
  const money = d.settings.moneySetupDone
    ? {
        accounts: accts.map((a) => ({ id: a._id, name: a.name, balance: bal[a._id] ?? 0 })),
        total: accts.reduce((s, a) => s + Math.round((bal[a._id] ?? 0) * 100), 0) / 100,
        ...loanTotals(d.loans, d.entries),
        upcoming: d.recurring
          .map((r) => ({ name: r.name, amount: r.amount, date: upcomingThisMonth(r, today) }))
          .filter((r): r is { name: string; amount: number; date: string } => r.date !== null)
          .sort((a, b) => (a.date < b.date ? -1 : 1)),
      }
    : null;

  /* Body */
  const log = d.bodyLogs.find((l) => l._id === today);
  const gymDays = new Set(d.bodyLogs.filter((l) => l.gym).map((l) => l._id));
  const weights = d.bodyLogs.filter((l) => l.weightKg !== null).sort((a, b) => (a._id < b._id ? -1 : 1));
  const latest = weights.at(-1);
  const body = {
    waterMl: log?.waterMl ?? 0,
    waterGoalMl: d.settings.waterGoalL * 1000,
    steps: log?.steps ?? 0,
    stepsGoal: d.settings.stepsGoal,
    gymToday: !!log?.gym,
    gymTarget: d.settings.gymDaysPerWeek,
    ...gymStreak(gymDays, today, d.settings.gymDaysPerWeek),
    weight: latest ? { kg: latest.weightKg as number, date: latest._id, change: weights.length > 1 ? Math.round(((latest.weightKg as number) - (weights[0].weightKg as number)) * 10) / 10 : null, since: weights[0]._id } : null,
  };

  /* Goals and reading */
  const goal = [...d.goals].sort((a, b) => a.order - b.order)[0];
  const gp = goal ? progress(goal.sections) : null;
  const goals = goal && gp ? { id: goal._id, title: goal.title, done: gp.done, total: gp.total, next: nextUp(goal.sections) } : null;
  const reading = d.reading.filter((r) => !r.end).sort((a, b) => (a.start < b.start ? 1 : -1));

  return {
    today,
    routine: { ...routine, next, blocks: BLOCKS.length },
    focusTodayMs: focusToday(d.focusSessions, now),
    live,
    money,
    body,
    goals,
    reading,
  };
}

export type HomeSnapshot = ReturnType<typeof homeSnapshot>;
