"use client";

import { useEffect, type ReactNode } from "react";
import { Loaded } from "@/components/ui";
import { postDueRecurring, useMoney } from "@/lib/client/money";
import { useSettings } from "@/lib/client/settings";
import MoneySetup from "./MoneySetup";

export type Money = ReturnType<typeof useMoney>;

/** Loads money data once for any money screen, and shows first-run setup until it's done. */
export default function MoneyGate({ children }: { children: (m: Money) => ReactNode }) {
  const m = useMoney();
  const s = useSettings();
  const ready = s.settings.moneySetupDone;
  useEffect(() => {
    if (ready) void postDueRecurring();
  }, [ready]);
  return (
    <Loaded from={[...m.sources, s]} skeleton={[150, 120, 260]}>
      {() => (s.settings.moneySetupDone && m.accounts.length ? <>{children(m)}</> : <MoneySetup settings={s.settings} />)}
    </Loaded>
  );
}
