"use client";

import { useSyncExternalStore } from "react";

/**
 * Online/offline as the app experiences it: the browser's own events plus our failed requests
 * (a phone on a captive portal reports "online" while nothing gets through).
 */
let offline = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function reportOffline() {
  if (!offline) {
    offline = true;
    emit();
  }
}
export function reportOnline() {
  if (offline) {
    offline = false;
    emit();
  }
}
export const isOffline = () => offline;

let bound = false;
function subscribe(l: () => void) {
  listeners.add(l);
  if (!bound && typeof window !== "undefined") {
    bound = true;
    window.addEventListener("offline", reportOffline);
    window.addEventListener("online", () => {
      reportOnline();
      window.dispatchEvent(new Event("jh:reconnect"));
    });
    if (navigator.onLine === false) offline = true;
  }
  return () => listeners.delete(l);
}

export function useOffline(): boolean {
  return useSyncExternalStore(subscribe, () => offline, () => false);
}
