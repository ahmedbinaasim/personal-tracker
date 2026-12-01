"use client";

import { useSyncExternalStore } from "react";

/**
 * Tracks whether a newer build of the app is waiting. The service worker activates itself
 * (skipWaiting + clients.claim), but the page that is already open keeps its old JavaScript,
 * so we tell the person and let them reload when it suits them.
 */

interface UpdateState {
  /** A new version has taken over; reload to run it. */
  ready: boolean;
  checking: boolean;
  checkedAt: number | null;
}

const SERVER: UpdateState = { ready: false, checking: false, checkedAt: null };
let state: UpdateState = SERVER;
let registration: ServiceWorkerRegistration | null = null;
const listeners = new Set<() => void>();

function set(next: Partial<UpdateState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export const setRegistration = (r: ServiceWorkerRegistration) => {
  registration = r;
};
export const markUpdateReady = () => set({ ready: true });

export function useUpdateState(): UpdateState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => SERVER,
  );
}

/** Ask the browser to look for a new service worker now. */
export async function checkForUpdates(): Promise<"ready" | "current" | "unsupported"> {
  if (!registration) return "unsupported";
  set({ checking: true });
  try {
    await registration.update();
    // A new worker installs and activates within a moment; give it a short window to announce itself.
    for (let i = 0; i < 12 && !state.ready; i++) await new Promise((r) => setTimeout(r, 250));
  } catch {
    /* offline: report "current" below */
  }
  set({ checking: false, checkedAt: Date.now() });
  return state.ready ? "ready" : "current";
}

export const reloadApp = () => window.location.reload();
