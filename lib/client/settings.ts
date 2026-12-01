"use client";

import { DEFAULT_SETTINGS, type Settings } from "@/lib/schemas";
import { save, useCollection } from "./data";

const ID = "app";

/** App settings live in one record; missing fields fall back to the defaults. */
export function useSettings() {
  const c = useCollection("settings");
  const doc = c.byId[ID];
  const settings: Settings = { ...DEFAULT_SETTINGS, ...(doc ? pick(doc) : {}) };
  return { settings, status: c.status, error: c.error, reload: c.reload };
}

function pick(doc: Record<string, unknown>): Partial<Settings> {
  const out: Partial<Settings> = {};
  for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) if (k in doc) (out as Record<string, unknown>)[k] = doc[k];
  return out;
}

export function updateSettings(current: Settings, patch: Partial<Settings>) {
  return save("settings", ID, { ...current, ...patch });
}
