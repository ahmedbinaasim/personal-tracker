"use client";

import { useSyncExternalStore } from "react";
import { todayKey } from "@/lib/time";

/** Ticks every 15 s and on focus, so the day rolls over at 4 AM without a reload. */
function subscribe(cb: () => void) {
  const id = setInterval(cb, 15_000);
  document.addEventListener("visibilitychange", cb);
  return () => {
    clearInterval(id);
    document.removeEventListener("visibilitychange", cb);
  };
}

export function useToday(): string | null {
  return useSyncExternalStore(subscribe, () => todayKey(), () => null);
}

/** A clock that ticks every `ms` (for live timers). */
export function useNow(ms = 1000): number | null {
  return useSyncExternalStore(
    (cb) => {
      const id = setInterval(cb, ms);
      document.addEventListener("visibilitychange", cb);
      return () => {
        clearInterval(id);
        document.removeEventListener("visibilitychange", cb);
      };
    },
    () => Math.floor(Date.now() / ms) * ms,
    () => null,
  );
}
