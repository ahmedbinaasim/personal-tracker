"use client";

import { useState } from "react";
import DayNav from "@/components/DayNav";
import { Icon, Loaded, Ring, Section, Skeleton, Tick } from "@/components/ui";
import { gymDaysInWeek } from "@/lib/body";
import { updateBodyLog } from "@/lib/client/body";
import { peek, save, useCollection } from "@/lib/client/data";
import { useSettings } from "@/lib/client/settings";
import { useNow, useToday } from "@/lib/client/useToday";
import type { BodyLog, RoutineDay } from "@/lib/schemas";
import { BLOCKS, COUNTED, currentBlock, dayProgress, fullDayStreak, routineMinutes, spanLabel, type Block } from "@/lib/routine";
import { addDays, karachiMinutes, WEEKDAY_SHORT, weekStart } from "@/lib/time";

type Ticks = Record<string, boolean>;

export default function RoutineView() {
  const today = useToday();
  const days = useCollection("routineDays");
  const logs = useCollection("bodyLogs");
  const s = useSettings();
  if (!today) return <Skeleton rows={[140, 520]} />;
  return (
    <Loaded from={[days, logs, s]} skeleton={[140, 520]}>
      {() => <Routine today={today} days={days.byId} logs={logs.byId} gymTarget={s.settings.gymDaysPerWeek} />}
    </Loaded>
  );
}

function toggle(day: string, id: string) {
  const cur = peek("routineDays", day);
  const ticks: Ticks = { ...(cur?.ticks ?? {}) };
  ticks[id] = !ticks[id];
  return save("routineDays", day, { ticks });
}

function Routine({
  today,
  days,
  logs,
  gymTarget,
}: {
  today: string;
  days: Record<string, RoutineDay>;
  logs: Record<string, BodyLog & { _id: string }>;
  gymTarget: number;
}) {
  const [day, setDay] = useState(today);
  const now = useNow(30_000);
  const ticks: Ticks = days[day]?.ticks ?? {};
  const gym = !!logs[day]?.gym;
  const progress = dayProgress(ticks);
  const streak = fullDayStreak((d) => dayProgress(days[d]?.ticks ?? {}).full, today);
  const gymDays = new Set(Object.values(logs).filter((l) => l.gym).map((l) => l._id));
  const gymWeek = gymDaysInWeek(gymDays, day);
  const nowBlock = day === today && now !== null ? currentBlock(routineMinutes(karachiMinutes(now))) : null;

  return (
    <>
      <DayNav day={day} today={today} onChange={setDay} />

      <div className="glass flex items-center gap-5 p-5">
        <Ring size={92} stroke={8} progress={progress.done / progress.total} tone={progress.full ? "gold" : "glow"}>
          <span className={`display text-[24px] ${progress.full ? "text-gold" : ""}`}>{Math.round((progress.done / progress.total) * 100)}%</span>
        </Ring>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-[14px] text-dim">
            {progress.done} of {progress.total} done{progress.full ? " · full day" : ""}
          </p>
          <p className="flex items-center gap-2 text-[15px]">
            <Icon.flame size={18} className={streak > 0 ? "text-gold" : "text-faint"} />
            {streak} full {streak === 1 ? "day" : "days"} in a row
          </p>
          <span className="pill" data-on={gymWeek >= gymTarget}>
            Gym {gymWeek}/{gymTarget} this week
          </span>
        </div>
      </div>

      <ol className="mt-6 space-y-2" aria-label="Routine blocks">
        {BLOCKS.map((b) => (
          <BlockRow key={b.id} block={b} ticks={ticks} gym={gym} now={nowBlock?.id === b.id} onTick={(id) => void toggle(day, id)} onGym={() => void updateBodyLog(day, { gym: !gym })} />
        ))}
      </ol>

      <Section title="This week">
        <WeekGrid today={today} days={days} logs={logs} />
      </Section>
    </>
  );
}

function BlockRow({ block, ticks, gym, now, onTick, onGym }: { block: Block; ticks: Ticks; gym: boolean; now: boolean; onTick: (id: string) => void; onGym: () => void }) {
  const done = block.gym ? gym : !!ticks[block.id];
  return (
    <li className={`panel flex items-stretch overflow-hidden transition-colors ${now ? "!border-glow/60 shadow-[0_0_24px_rgba(137,207,240,.12)]" : ""}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        onClick={block.gym ? onGym : () => onTick(block.id)}
        className="flex min-h-[62px] min-w-0 flex-1 items-center gap-3.5 px-4 py-2.5 text-left"
      >
        <Tick on={done} />
        <span className="min-w-0 flex-1">
          <span className={`block text-[15.5px] font-semibold ${done ? "text-dim line-through decoration-ridge" : ""}`}>{block.name}</span>
          <span className="block text-[12.5px] text-dim">
            {spanLabel(block)}
            {now && <span className="ml-2 text-glow">Now</span>}
            {block.gym && <span className="ml-2 text-faint">Counts in Body, not in today&apos;s %</span>}
          </span>
        </span>
      </button>
      {block.prayer && (
        <button
          type="button"
          role="checkbox"
          aria-checked={!!ticks[block.prayer.id]}
          onClick={() => onTick(block.prayer!.id)}
          className={`flex min-w-[96px] items-center justify-center gap-2 border-l border-ridge px-3 text-[14px] font-medium transition-colors ${ticks[block.prayer.id] ? "bg-glow/10 text-glow" : "text-dim hover:text-ink"}`}
        >
          {ticks[block.prayer.id] ? <Icon.check size={16} /> : <span className="h-3.5 w-3.5 rounded-full border border-current" aria-hidden />}
          {block.prayer.name}
        </button>
      )}
    </li>
  );
}

function WeekGrid({ today, days, logs }: { today: string; days: Record<string, RoutineDay>; logs: Record<string, BodyLog> }) {
  const mon = weekStart(today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const rows = BLOCKS.flatMap((b) => [{ id: b.id, label: b.name, gym: !!b.gym }, ...(b.prayer ? [{ id: b.prayer.id, label: b.prayer.name, gym: false }] : [])]);
  return (
    <div className="panel overflow-x-auto p-4">
      <table className="w-full border-separate border-spacing-y-1 text-[12.5px]">
        <thead>
          <tr>
            <th className="w-[44%] text-left font-normal text-faint" scope="col">
              <span className="sr-only">Tick</span>
            </th>
            {week.map((d, i) => (
              <th key={d} scope="col" className={`text-center font-semibold ${d === today ? "text-glow" : "text-dim"}`}>
                {WEEKDAY_SHORT[i]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row" className="truncate pr-2 text-left font-normal text-dim">
                {r.label}
              </th>
              {week.map((d) => {
                const on = r.gym ? !!logs[d]?.gym : !!days[d]?.ticks?.[r.id];
                const future = d > today;
                return (
                  <td key={d} className="text-center">
                    <span
                      className={`inline-block h-3 w-3 rounded-full ${on ? "bg-glow shadow-[0_0_8px_rgba(137,207,240,.6)]" : future ? "border border-ridge/40" : "border border-ridge"}`}
                      aria-label={on ? "done" : future ? "upcoming" : "not done"}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
          <tr>
            <th scope="row" className="pt-2 text-left font-semibold">
              Day
            </th>
            {week.map((d) => {
              const p = dayProgress(days[d]?.ticks ?? {});
              return (
                <td key={d} className={`pt-2 text-center font-semibold ${p.full ? "text-gold" : "text-dim"}`}>
                  {d > today ? "" : `${Math.round((p.done / COUNTED.length) * 100)}%`}
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
