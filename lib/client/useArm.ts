"use client";

import { useEffect, useState } from "react";

/** Two-tap confirm: the first tap arms, a second tap within `ms` runs the action, otherwise it disarms. */
export function useArm(ms = 4000) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), ms);
    return () => clearTimeout(t);
  }, [armed, ms]);
  const tap = (action: () => void) => {
    if (!armed) return setArmed(true);
    setArmed(false);
    action();
  };
  return { armed, tap };
}
