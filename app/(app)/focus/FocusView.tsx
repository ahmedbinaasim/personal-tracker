"use client";

import { useEffect, useState } from "react";
import FoxRing from "@/components/fox/FoxRing";
import { Field, Icon, Loaded, Section, Skeleton } from "@/components/ui";
import { newId } from "@/lib/client/api";
import { fieldsOf, load, remove, save, useCollection } from "@/lib/client/data";
import { askNotificationPermission } from "@/lib/client/notify";
import { useNow } from "@/lib/client/useToday";
import type { DocOf } from "@/lib/schemas";
import { clock, duration, focusedMs, focusRemainingMs, focusToday, pauseFocus, resumeFocus } from "@/lib/timer";
import { todayKey, clockTime } from "@/lib/time";

type Session = DocOf<"focusSessions">;

const PRESETS = [
  { min: 25, label: "25 min" },
  { min: 50, label: "50 min" },
  { min: 90, label: "90 min" },
  { min: 120, label: "2 h" },
  { min: 180, label: "3 h" },
];

/** "under a minute" for tiny sessions, otherwise "1h 05m". */
const spent = (ms: number) => (ms < 60_000 ? "under a minute" : duration(ms));

const timeOf = clockTime;

export default function FocusView() {
  const sessions = useCollection("focusSessions");
  const now = useNow(1000);
  if (now === null) return <Skeleton rows={[300, 120]} />;
  return (
    <Loaded from={[sessions]} skeleton={[300, 120]}>
      {() => <Focus sessions={sessions.docs} now={now} />}
    </Loaded>
  );
}

function Focus({ sessions, now }: { sessions: Session[]; now: number }) {
  const live = sessions.find((s) => s.status === "running" || s.status === "paused") ?? null;
  const today = todayKey(now);
  const todays = sessions.filter((s) => s.endedAt && todayKey(Date.parse(s.endedAt)) === today).sort((a, b) => (a.endedAt! < b.endedAt! ? 1 : -1));
  const total = focusToday(sessions, now);

  return (
    <>
      {live ? <Running s={live} now={now} /> : <Idle />}
      <Section title="Today" right={<span className="text-[14px] font-semibold text-glow">{spent(total)} focused</span>}>
        {todays.length === 0 ? (
          <div className="panel px-5 py-6 text-center text-[14px] text-dim">Finished sessions show up here.</div>
        ) : (
          <ul className="panel divide-y divide-ridge">
            {todays.map((s) => (
              <li key={s._id} className="flex min-h-[58px] items-center gap-3 px-4 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px]">{s.label || "Focus"}</p>
                  <p className="text-[12.5px] text-dim">
                    {timeOf(s.startedAt)} to {timeOf(s.endedAt!)} · {s.status === "done" ? "completed" : "stopped early"}
                  </p>
                </div>
                <span className={`display text-[18px] ${s.status === "done" ? "text-gold" : ""}`}>{spent((s.focusedSec ?? 0) * 1000)}</span>
                <button type="button" className="btn btn-ghost h-10 w-10 min-h-0 px-0 text-faint hover:text-clay" aria-label="Delete session" onClick={() => void remove("focusSessions", s._id, { label: "Session deleted" })}>
                  <Icon.trash size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <div className="h-28" aria-hidden />
    </>
  );
}

function Idle() {
  const [preset, setPreset] = useState<number | "custom">(180);
  const [hours, setHours] = useState("1");
  const [mins, setMins] = useState("0");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const minutes = preset === "custom" ? Math.round(Number(hours || 0) * 60 + Number(mins || 0)) : preset;

  async function start() {
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 24 * 60) return setError("Choose between 1 minute and 24 hours.");
    setError(null);
    setBusy(true);
    void askNotificationPermission();
    const ok = await save("focusSessions", newId(), {
      label: label.trim(),
      durationSec: minutes * 60,
      startedAt: new Date().toISOString(),
      status: "running",
      pausedAt: null,
      pausedMs: 0,
      endedAt: null,
      focusedSec: null,
    });
    setBusy(false);
    if (!ok) void load("focusSessions", { force: true }); // a session may already run on another device
  }

  return (
    <>
      <FoxRing progress={0}>
        <span className="sr-only">Ready to focus</span>
      </FoxRing>
      <p className="display mt-5 text-center text-[52px] leading-none">{clock((Number.isFinite(minutes) ? minutes : 0) * 60_000)}</p>
      <div className="panel mt-6 space-y-5 p-5">
        <div>
          <p className="mb-2 text-[14px] font-medium">How long</p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button key={p.min} type="button" className="pill min-h-[40px] px-4" data-on={preset === p.min} aria-pressed={preset === p.min} onClick={() => setPreset(p.min)}>
                {p.label}
              </button>
            ))}
            <button type="button" className="pill min-h-[40px] px-4" data-on={preset === "custom"} aria-pressed={preset === "custom"} onClick={() => setPreset("custom")}>
              Custom
            </button>
          </div>
          {preset === "custom" && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Hours">{(id) => <input id={id} className="field" inputMode="numeric" value={hours} onChange={(e) => setHours(e.target.value.replace(/\D/g, ""))} />}</Field>
              <Field label="Minutes">{(id) => <input id={id} className="field" inputMode="numeric" value={mins} onChange={(e) => setMins(e.target.value.replace(/\D/g, ""))} />}</Field>
            </div>
          )}
          {error && (
            <p role="alert" className="mt-2 text-[13px] text-clay">
              {error}
            </p>
          )}
        </div>
        <Field label="What you're working on" hint="Optional">
          {(id) => <input id={id} className="field" maxLength={120} placeholder="e.g. mcp-audit checks" value={label} onChange={(e) => setLabel(e.target.value)} />}
        </Field>
      </div>
      <BottomAction>
        <button type="button" className="btn btn-primary h-16 w-full rounded-full text-[18px] shadow-[var(--float-shadow)]" disabled={busy} onClick={() => void start()}>
          <Icon.play size={20} />
          {busy ? "Starting…" : "Start focus"}
        </button>
      </BottomAction>
    </>
  );
}

function BottomAction({ children }: { children: React.ReactNode }) {
  return <div className="fixed inset-x-0 bottom-[calc(6.6rem+env(safe-area-inset-bottom))] z-30 mx-auto flex w-full max-w-[32rem] gap-2 px-4">{children}</div>;
}

function Running({ s, now }: { s: Session; now: number }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  const remaining = focusRemainingMs(s, now);
  const progress = 1 - remaining / (s.durationSec * 1000);
  const paused = s.status === "paused";

  const togglePause = () => {
    const t = Date.now();
    void save("focusSessions", s._id, fieldsOf(paused ? resumeFocus(s, t) : pauseFocus(s, t)));
  };
  const stop = () => {
    if (!armed) return setArmed(true);
    const t = Date.now();
    void save("focusSessions", s._id, {
      ...fieldsOf(s),
      status: "stopped",
      pausedAt: null,
      endedAt: new Date(t).toISOString(),
      focusedSec: Math.round(focusedMs(s, t) / 1000),
    });
  };

  return (
    <>
      <p className={`text-center text-[15px] font-semibold ${paused ? "text-dim" : "text-glow"}`}>{paused ? "Paused" : s.label || "Focusing"}</p>
      <p className="mb-4 mt-0.5 text-center text-[13.5px] text-dim">
        {duration(s.durationSec * 1000)} session · started {timeOf(s.startedAt)}
      </p>
      <FoxRing progress={progress} />
      <p className={`display mt-5 text-center text-[56px] leading-none ${paused ? "text-dim" : ""}`} role="timer" aria-live="off" aria-label={`${clock(remaining)} left`}>
        {clock(remaining)}
      </p>
      <p className="mt-2 text-center text-[13.5px] text-dim">{spent(focusedMs(s, now))} focused so far</p>
      <BottomAction>
        <button type="button" className="btn h-16 flex-1 rounded-full text-[17px] shadow-[var(--float-shadow)] backdrop-blur" onClick={togglePause}>
          {paused ? <Icon.play size={20} /> : <Icon.pause size={20} />}
          {paused ? "Resume" : "Pause"}
        </button>
        <button
          type="button"
          className={`btn h-16 flex-1 rounded-full text-[17px] shadow-[var(--float-shadow)] ${armed ? "!border-clay !bg-clay !text-night" : "!border-clay/60 bg-[var(--clay-bg)] !text-clay"}`}
          onClick={stop}
        >
          <Icon.stop size={18} />
          {armed ? "Tap to stop" : "Stop"}
        </button>
      </BottomAction>
    </>
  );
}
