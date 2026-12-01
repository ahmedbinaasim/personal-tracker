"use client";

import { useEffect } from "react";
import { fieldsOf, save, useCollection } from "@/lib/client/data";
import { chime, notifyOnce } from "@/lib/client/notify";
import { toast } from "@/lib/client/toast";
import { useNow } from "@/lib/client/useToday";
import { duration, fastElapsed, focusRemainingMs, goalReached } from "@/lib/timer";

/**
 * Watches running timers from any screen: a fast reaching its goal, and a focus session reaching
 * zero (which it also marks done, so the session is saved even if the Focus screen isn't open).
 */
export default function LiveWatcher() {
  const fasts = useCollection("fasts");
  const focus = useCollection("focusSessions");
  const now = useNow(1000);
  const activeFast = fasts.docs.find((f) => f.end === null);
  const running = focus.docs.find((f) => f.status === "running");

  useEffect(() => {
    if (!activeFast || now === null) return;
    if (goalReached(fastElapsed(activeFast.start, null, now), activeFast.goalH)) {
      void notifyOnce(`fast-goal-${activeFast._id}`, `${activeFast.goalH}-hour fast done`, "You reached your fasting goal. End it whenever you're ready.", "/body/fast");
    }
  }, [activeFast, now]);

  useEffect(() => {
    if (!running || now === null || focusRemainingMs(running, now) > 0) return;
    const endedAt = new Date(Date.parse(running.startedAt) + running.durationSec * 1000 + running.pausedMs).toISOString();
    void save("focusSessions", running._id, { ...fieldsOf(running), status: "done", endedAt, pausedAt: null, focusedSec: running.durationSec });
    let fresh = true;
    try {
      // Only celebrate once per session on this device, even if the save is retried.
      fresh = !localStorage.getItem(`jh:notified:focus-${running._id}`);
    } catch {
      /* ignore */
    }
    if (fresh) {
      chime();
      toast(`Focus done: ${duration(running.durationSec * 1000)}${running.label ? ` of ${running.label}` : ""}`, { tone: "success", ms: 8000 });
    }
    void notifyOnce(`focus-${running._id}`, "Focus session done", `${duration(running.durationSec * 1000)}${running.label ? ` · ${running.label}` : ""}. Take a break.`, "/focus");
  }, [running, now]);

  return null;
}
