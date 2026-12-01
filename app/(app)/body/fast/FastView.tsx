"use client";

import { useEffect, useState } from "react";
import FoxRing from "@/components/fox/FoxRing";
import { Icon, Loaded, Section, Segmented, Skeleton } from "@/components/ui";
import { newId } from "@/lib/client/api";
import { fieldsOf, load, remove, save, useCollection } from "@/lib/client/data";
import { askNotificationPermission } from "@/lib/client/notify";
import { useSettings } from "@/lib/client/settings";
import { toast } from "@/lib/client/toast";
import { useNow } from "@/lib/client/useToday";
import type { DocOf } from "@/lib/schemas";
import { duration, fastElapsed, fastProgress, goalReached, parts } from "@/lib/timer";
import { fullDate, todayKey, clockTime } from "@/lib/time";

type FastDoc = DocOf<"fasts">;
const H = 3_600_000;
const pad = (n: number) => String(n).padStart(2, "0");
const timeOf = clockTime;

export default function FastView() {
  const fasts = useCollection("fasts");
  const s = useSettings();
  const now = useNow(1000);
  if (now === null) return <Skeleton rows={[300, 120]} />;
  return (
    <Loaded from={[fasts, s]} skeleton={[300, 120]}>
      {() => <Fasting docs={fasts.docs} now={now} defaultGoal={s.settings.fastGoalH} />}
    </Loaded>
  );
}

function Fasting({ docs, now, defaultGoal }: { docs: FastDoc[]; now: number; defaultGoal: number }) {
  const active = docs.find((f) => f.end === null) ?? null;
  const past = docs.filter((f) => f.end !== null).sort((a, b) => (a.start < b.start ? 1 : -1));
  return (
    <>
      {active ? <Running fast={active} now={now} /> : <Idle now={now} defaultGoal={defaultGoal} last={past[0]} />}
      <Section title="History">
        {past.length === 0 ? (
          <div className="panel px-5 py-6 text-center text-[14px] text-dim">Finished fasts show up here.</div>
        ) : (
          <ul className="panel divide-y divide-ridge">
            {past.slice(0, 30).map((f) => {
              const ms = fastElapsed(f.start, f.end, now);
              const hit = goalReached(ms, f.goalH);
              return (
                <li key={f._id} className="flex min-h-[60px] items-center gap-3 px-4 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px]">{fullDate(todayKey(Date.parse(f.end!)))}</p>
                    <p className="text-[13px] text-dim">
                      {timeOf(f.start)} to {timeOf(f.end!)}
                      {f.goalH ? ` · goal ${f.goalH} h` : ""}
                    </p>
                  </div>
                  <span className={`display text-[19px] ${hit ? "text-gold" : ""}`}>{duration(ms)}</span>
                  <button type="button" className="btn btn-ghost h-10 w-10 min-h-0 px-0 text-faint hover:text-clay" aria-label="Delete this fast" onClick={() => void remove("fasts", f._id, { label: "Fast deleted" })}>
                    <Icon.trash size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
      <div className="h-24" aria-hidden />
    </>
  );
}

function Counter({ ms }: { ms: number }) {
  const p = parts(ms);
  const cells: [string, number][] = [
    ["days", p.d],
    ["hours", p.h],
    ["min", p.m],
    ["sec", p.s],
  ];
  return (
    <div className="mx-auto mt-6 grid max-w-[22rem] grid-cols-4 gap-2" role="timer" aria-label={`Fasting for ${duration(ms)}`}>
      {cells.map(([l, v]) => (
        <div key={l} className="panel py-3 text-center">
          <div className="display text-[30px] leading-none">{pad(v)}</div>
          <div className="label mt-1 !text-[12px]">{l}</div>
        </div>
      ))}
    </div>
  );
}

function ThumbButton({ children, onClick, tone }: { children: React.ReactNode; onClick: () => void; tone: "start" | "end" | "confirm" }) {
  const cls =
    tone === "start" ? "btn-primary" : tone === "confirm" ? "!border-clay !bg-clay !text-night" : "!border-clay/60 !text-clay bg-[var(--clay-bg)]";
  return (
    <div className="fixed inset-x-0 bottom-[calc(6.6rem+env(safe-area-inset-bottom))] z-30 mx-auto w-full max-w-[32rem] px-4">
      <button type="button" onClick={onClick} className={`btn h-16 w-full rounded-full text-[18px] shadow-[var(--float-shadow)] ${cls}`}>
        {children}
      </button>
    </div>
  );
}

function Running({ fast, now }: { fast: FastDoc; now: number }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  const ms = fastElapsed(fast.start, null, now);
  const done = goalReached(ms, fast.goalH);
  const left = fast.goalH * H - ms;

  async function end() {
    if (!armed) return setArmed(true);
    setArmed(false);
    const ok = await save("fasts", fast._id, { ...fieldsOf(fast), end: new Date().toISOString() });
    if (ok) toast(`Fast ended: ${duration(ms)}${done ? ", goal reached" : ""}`, { tone: "success" });
  }

  return (
    <>
      <p className={`text-center text-[15px] font-semibold ${done ? "text-gold" : "text-glow"}`}>{done ? "Goal reached" : "Fasting"}</p>
      <p className="mb-4 mt-0.5 text-center text-[13.5px] text-dim">
        Started {timeOf(fast.start)} {todayKey(Date.parse(fast.start)) !== todayKey(now) ? `on ${fullDate(todayKey(Date.parse(fast.start)))}` : "today"}
        {fast.goalH ? (done ? ` · ${fast.goalH} h goal met` : ` · ${duration(left)} to your ${fast.goalH} h goal`) : ""}
      </p>
      <FoxRing progress={fastProgress(ms, fast.goalH)} tone={done ? "gold" : "glow"} />
      <Counter ms={ms} />
      <ThumbButton tone={armed ? "confirm" : "end"} onClick={end}>
        {armed ? "Tap again to end" : "End Fast"}
      </ThumbButton>
    </>
  );
}

const AGO = [
  { value: "0", label: "Now" },
  { value: "1", label: "1 h ago" },
  { value: "2", label: "2 h ago" },
  { value: "4", label: "4 h ago" },
  { value: "custom", label: "Custom" },
];

function toLocalInput(ms: number): string {
  const d = new Date(ms + 5 * H); // Karachi wall clock
  return d.toISOString().slice(0, 16);
}

function Idle({ now, defaultGoal, last }: { now: number; defaultGoal: number; last?: FastDoc }) {
  const [ago, setAgo] = useState("0");
  const [custom, setCustom] = useState(() => toLocalInput(now - H));
  const [goal, setGoal] = useState(String(defaultGoal));
  const [busy, setBusy] = useState(false);

  async function start() {
    let startMs = now - Number(ago === "custom" ? 0 : ago) * H;
    if (ago === "custom") {
      startMs = Date.parse(`${custom}:00+05:00`);
      if (!Number.isFinite(startMs)) return toast("Pick a valid start time.", { tone: "error" });
      if (startMs > Date.now()) return toast("The start time can't be in the future.", { tone: "error" });
      if (Date.now() - startMs > 7 * 24 * H) return toast("The start time must be within the last 7 days.", { tone: "error" });
    }
    setBusy(true);
    void askNotificationPermission();
    const ok = await save("fasts", newId(), { start: new Date(startMs).toISOString(), end: null, goalH: Number(goal) });
    setBusy(false);
    if (!ok) void load("fasts", { force: true }); // e.g. a fast was started on another device
  }

  return (
    <>
      <p className="text-center text-[15px] font-semibold text-dim">Not fasting</p>
      <p className="mb-4 mt-0.5 text-center text-[13.5px] text-dim">{last ? `Last fast: ${duration(fastElapsed(last.start, last.end, now))}, ended ${fullDate(todayKey(Date.parse(last.end!)))}` : "Start your first fast below."}</p>
      <FoxRing progress={0} />
      <div className="panel mt-6 space-y-5 p-5">
        <div>
          <p className="mb-2 text-[14px] font-medium">Started</p>
          <div className="flex flex-wrap gap-2">
            {AGO.map((a) => (
              <button key={a.value} type="button" className="pill min-h-[40px] px-4" data-on={ago === a.value} aria-pressed={ago === a.value} onClick={() => setAgo(a.value)}>
                {a.label}
              </button>
            ))}
          </div>
          {ago === "custom" && (
            <input type="datetime-local" aria-label="Start time" className="field mt-3" value={custom} max={toLocalInput(now)} onChange={(e) => setCustom(e.target.value)} />
          )}
        </div>
        <div>
          <p className="mb-2 text-[14px] font-medium">Goal</p>
          <Segmented
            label="Fasting goal"
            value={goal}
            onChange={setGoal}
            options={[
              { value: "0", label: "None" },
              { value: "16", label: "16 h" },
              { value: "18", label: "18 h" },
              { value: "24", label: "24 h" },
            ]}
          />
        </div>
      </div>
      <ThumbButton tone="start" onClick={() => !busy && void start()}>
        {busy ? "Starting…" : "Start Fast"}
      </ThumbButton>
    </>
  );
}
