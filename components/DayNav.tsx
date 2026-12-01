"use client";

import { Icon } from "@/components/ui";
import { addDays, fullDate, longDate } from "@/lib/time";

/** Previous / next day with "Today" and a way back; never goes past today. */
export default function DayNav({ day, today, onChange }: { day: string; today: string; onChange: (d: string) => void }) {
  const isToday = day === today;
  return (
    <div className="mb-3">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="btn btn-ghost h-11 w-11 min-h-0 px-0" aria-label="Previous day" onClick={() => onChange(addDays(day, -1))}>
          <Icon.left />
        </button>
        <div className="text-center">
          <p className="display text-[22px] leading-tight">{isToday ? "Today" : longDate(day).weekday}</p>
          <p className="text-[13px] text-dim">{fullDate(day)}</p>
        </div>
        <button type="button" className="btn btn-ghost h-11 w-11 min-h-0 px-0" aria-label="Next day" disabled={isToday} onClick={() => onChange(addDays(day, 1))}>
          <Icon.right />
        </button>
      </div>
      {!isToday && (
        <button type="button" className="mt-1 w-full text-center text-[13px] text-glow" onClick={() => onChange(today)}>
          Back to today
        </button>
      )}
    </div>
  );
}
