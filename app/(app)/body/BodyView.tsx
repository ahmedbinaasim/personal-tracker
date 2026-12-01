"use client";

import { useState } from "react";
import { DayBars, TrendLine } from "@/components/charts";
import DayNav from "@/components/DayNav";
import { Bar, Icon, Loaded, Section, Skeleton, Stepper } from "@/components/ui";
import { accountabilityMessage, EMPTY_LOG, gymStreak, lastDays, litres, stepsText } from "@/lib/body";
import { updateBodyLog } from "@/lib/client/body";
import { peek, useCollection } from "@/lib/client/data";
import { useSettings } from "@/lib/client/settings";
import { toast } from "@/lib/client/toast";
import { useToday } from "@/lib/client/useToday";
import type { BodyLog, Settings } from "@/lib/schemas";
import { addDays, diffDays, shortDate, WEEKDAY_SHORT, weekdayIndex, weekStart } from "@/lib/time";

export default function BodyView() {
  const today = useToday();
  const logs = useCollection("bodyLogs");
  const s = useSettings();
  if (!today) return <Skeleton />;
  return (
    <Loaded from={[logs, s]} skeleton={[420, 160, 200]}>
      {() => <Body today={today} byId={logs.byId} settings={s.settings} />}
    </Loaded>
  );
}

function logFor(byId: Record<string, BodyLog>, day: string): BodyLog {
  const d = byId[day];
  return d ? { waterMl: d.waterMl, steps: d.steps, gym: d.gym, meals: d.meals, weightKg: d.weightKg } : EMPTY_LOG;
}

function Body({ today, byId, settings }: { today: string; byId: Record<string, BodyLog & { _id: string }>; settings: Settings }) {
  const [day, setDay] = useState(today);
  const log = logFor(byId, day);

  const gymDays = new Set(Object.values(byId).filter((l) => l.gym).map((l) => l._id));
  const streak = gymStreak(gymDays, today, settings.gymDaysPerWeek);

  return (
    <>
      <DayNav day={day} today={today} onChange={setDay} />

      <div className="glass space-y-6 p-5">
        <Water day={day} log={log} goalL={settings.waterGoalL} />
        <div className="h-px bg-ridge" />
        <Steps key={`steps-${day}-${log.steps}`} day={day} log={log} goal={settings.stepsGoal} />
        <div className="h-px bg-ridge" />
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[15px] font-semibold">Gym</p>
            <p className="text-[13px] text-dim">{log.gym ? "Went today" : "Not yet"}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={log.gym}
            aria-label="Went to the gym"
            onClick={() => void updateBodyLog(day, { gym: !log.gym })}
            className={`relative h-[34px] w-[60px] rounded-full border transition-colors ${log.gym ? "border-glow bg-glow/90" : "border-ridge bg-night"}`}
          >
            <span className={`absolute top-[3px] h-[26px] w-[26px] rounded-full transition-[left,background-color] duration-200 ${log.gym ? "left-[29px] bg-night" : "left-[3px] bg-dim"}`} />
          </button>
        </div>
        <div className="h-px bg-ridge" />
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[15px] font-semibold">Meals</p>
            <p className="text-[13px] text-dim">How many times you ate</p>
          </div>
          <Stepper label="meals" value={log.meals} max={20} onChange={(v) => void updateBodyLog(day, { meals: v })} />
        </div>
        <div className="h-px bg-ridge" />
        <Weight key={`w-${day}-${log.weightKg}`} day={day} log={log} />
      </div>

      <SendButton day={day} log={log} />

      <Section title="Gym">
        <GymCard byId={byId} today={today} streak={streak} target={settings.gymDaysPerWeek} />
      </Section>

      <Section title="Last 7 days">
        <Week byId={byId} today={today} settings={settings} />
      </Section>

      <Section title="Weight">
        <WeightTrend byId={byId} />
      </Section>
    </>
  );
}

function Water({ day, log, goalL }: { day: string; log: BodyLog; goalL: number }) {
  const goalMl = goalL * 1000;
  const met = log.waterMl >= goalMl;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-[15px] font-semibold">Water</p>
        <p className="text-[13px] text-dim">Goal {litres(goalMl)}</p>
      </div>
      <p className={`display mt-1 text-[40px] leading-none ${met ? "text-gold" : ""}`}>{litres(log.waterMl)}</p>
      <div className="mt-3">
        <Bar value={log.waterMl / goalMl} tone={met ? "gold" : undefined} />
      </div>
      <div className="mt-4 grid grid-cols-[auto_1fr_1fr] gap-2">
        <button
          type="button"
          className="btn h-12 w-12 min-h-0 px-0"
          aria-label="Remove 250 ml"
          disabled={log.waterMl <= 0}
          onClick={() => void updateBodyLog(day, { waterMl: Math.max(0, (peek("bodyLogs", day)?.waterMl ?? 0) - 250) })}
        >
          <Icon.minus size={18} />
        </button>
        {[250, 500].map((ml) => (
          <button key={ml} type="button" className="btn" onClick={() => void updateBodyLog(day, { waterMl: Math.min(20_000, (peek("bodyLogs", day)?.waterMl ?? 0) + ml) })}>
            <Icon.plus size={16} />
            {ml} ml
          </button>
        ))}
      </div>
    </div>
  );
}

function Steps({ day, log, goal }: { day: string; log: BodyLog; goal: number }) {
  const [text, setText] = useState(log.steps ? String(log.steps) : "");
  const met = log.steps >= goal;
  const commit = () => {
    const n = text.trim() === "" ? 0 : Math.round(Number(text.replace(/[,\s]/g, "")));
    if (!Number.isFinite(n) || n < 0 || n > 200_000) {
      toast("Steps must be a number up to 200,000.", { tone: "error" });
      setText(log.steps ? String(log.steps) : "");
      return;
    }
    if (n !== log.steps) void updateBodyLog(day, { steps: n });
  };
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor="steps" className="text-[15px] font-semibold">
          Steps
        </label>
        <p className="text-[13px] text-dim">Goal {stepsText(goal)}</p>
      </div>
      <input
        id="steps"
        className={`field display mt-2 !text-[28px] ${met ? "!text-gold" : ""}`}
        inputMode="numeric"
        placeholder="0"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      />
      <div className="mt-3">
        <Bar value={log.steps / goal} tone={met ? "gold" : undefined} />
      </div>
    </div>
  );
}

function Weight({ day, log }: { day: string; log: BodyLog }) {
  const [text, setText] = useState(log.weightKg === null ? "" : String(log.weightKg));
  const commit = () => {
    const t = text.trim().replace(",", ".");
    const v = t === "" ? null : Math.round(Number(t) * 10) / 10;
    if (v !== null && (!Number.isFinite(v) || v < 20 || v > 400)) {
      toast("Weight must be between 20 and 400 kg.", { tone: "error" });
      setText(log.weightKg === null ? "" : String(log.weightKg));
      return;
    }
    if (v !== log.weightKg) void updateBodyLog(day, { weightKg: v });
  };
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <label htmlFor="weight" className="text-[15px] font-semibold">
          Weight
        </label>
        <p className="text-[13px] text-dim">Optional · kg</p>
      </div>
      <input
        id="weight"
        className="field display w-[7.5rem] text-right !text-[22px]"
        inputMode="decimal"
        placeholder="—"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      />
    </div>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers or a denied permission: fall back to a hidden textarea.
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

function SendButton({ day, log }: { day: string; log: BodyLog }) {
  async function send() {
    const text = accountabilityMessage(day, log);
    const copied = await copyText(text);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (e) {
        if ((e as DOMException)?.name === "AbortError") return; // closed the share sheet
      }
    }
    toast(copied ? "Copied. Paste it to your accountability partner." : "Couldn't copy. Long-press to copy from the preview instead.", { tone: copied ? "success" : "error" });
  }
  return (
    <div className="mt-4">
      <button type="button" className="btn btn-primary w-full" onClick={send}>
        <Icon.share size={18} />
        Send to Accountability Partner
      </button>
      <pre className="mt-3 select-all whitespace-pre-wrap rounded-[14px] border border-ridge bg-night/50 px-4 py-3 font-sans text-[14px] leading-relaxed text-dim" aria-label="Message preview">
        {accountabilityMessage(day, log)}
      </pre>
    </div>
  );
}

function GymCard({ byId, today, streak, target }: { byId: Record<string, BodyLog>; today: string; streak: { weeks: number; thisWeek: number }; target: number }) {
  const mon = weekStart(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const met = streak.thisWeek >= target;
  return (
    <div className="panel p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className={`display text-[34px] leading-none ${streak.weeks > 0 ? "text-gold" : ""}`}>
            {streak.weeks} {streak.weeks === 1 ? "week" : "weeks"}
          </p>
          <p className="mt-1 text-[13px] text-dim">Streak of weeks with {target}+ gym days</p>
        </div>
        <Icon.flame size={34} className={streak.weeks > 0 ? "text-gold" : "text-faint"} />
      </div>
      <div className="mt-5 flex items-center justify-between">
        {days.map((d, i) => {
          const went = !!byId[d]?.gym;
          const future = diffDays(d, today) > 0;
          return (
            <div key={d} className="flex flex-col items-center gap-1.5">
              <span
                className={`grid h-9 w-9 place-items-center rounded-full border text-[12px] ${went ? "border-glow bg-glow text-night shadow-[0_0_12px_rgba(137,207,240,.45)]" : future ? "border-ridge/50 text-faint" : "border-ridge text-dim"}`}
                aria-label={`${WEEKDAY_SHORT[i]} ${went ? "gym" : "no gym"}`}
              >
                {went ? <Icon.check size={16} /> : WEEKDAY_SHORT[i]}
              </span>
            </div>
          );
        })}
      </div>
      <p className={`mt-4 text-[14px] ${met ? "text-gold" : "text-dim"}`}>
        {met ? `This week is in: ${streak.thisWeek} of ${target} days.` : `This week: ${streak.thisWeek} of ${target} days.`}
      </p>
    </div>
  );
}

function Week({ byId, today, settings }: { byId: Record<string, BodyLog>; today: string; settings: Settings }) {
  const days = lastDays(today, 7);
  const labels = days.map((d) => WEEKDAY_SHORT[weekdayIndex(d)]);
  return (
    <div className="panel space-y-6 p-5">
      <div>
        <p className="mb-3 text-[14px] font-semibold">Water</p>
        <DayBars days={days} labels={labels} values={days.map((d) => byId[d]?.waterMl ?? 0)} goal={settings.waterGoalL * 1000} format={litres} />
      </div>
      <div>
        <p className="mb-3 text-[14px] font-semibold">Steps</p>
        <DayBars days={days} labels={labels} values={days.map((d) => byId[d]?.steps ?? 0)} goal={settings.stepsGoal} format={stepsText} />
      </div>
    </div>
  );
}

function WeightTrend({ byId }: { byId: Record<string, BodyLog & { _id: string }> }) {
  const points = Object.values(byId)
    .filter((l) => l.weightKg !== null)
    .sort((a, b) => (a._id < b._id ? -1 : 1))
    .slice(-60)
    .map((l) => ({ label: shortDate(l._id), value: l.weightKg as number }));
  if (points.length === 0)
    return (
      <div className="panel px-5 py-6 text-center text-[14px] text-dim">
        Log your weight on any day to start the trend line.
      </div>
    );
  const first = points[0].value;
  const last = points[points.length - 1].value;
  const change = Math.round((last - first) * 10) / 10;
  return (
    <div className="panel p-5">
      <div className="flex items-baseline justify-between">
        <p className="display text-[34px] leading-none">
          {last} <span className="text-[18px] text-dim">kg</span>
        </p>
        {points.length > 1 && (
          <p className={`text-[14px] ${change < 0 ? "text-gold" : "text-dim"}`}>
            {change > 0 ? "+" : ""}
            {change} kg since {points[0].label}
          </p>
        )}
      </div>
      <div className="mt-4">{points.length > 1 ? <TrendLine points={points} unit="kg" /> : <p className="text-[13px] text-dim">One more weigh-in draws the line.</p>}</div>
    </div>
  );
}
