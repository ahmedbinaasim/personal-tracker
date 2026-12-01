"use client";

import { useSyncExternalStore } from "react";
import { THEME_COLOR, THEME_KEY as KEY } from "@/lib/themeScript";

/**
 * Appearance is a per-device choice kept in this browser: dark (the default), light, or follow the
 * phone. The same rules run in an inline script before first paint (lib/themeScript.ts) so the app
 * never flashes the wrong theme.
 */
export type ThemeChoice = "dark" | "light" | "system";

const listeners = new Set<() => void>();

function read(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "system" ? v : "dark";
  } catch {
    return "dark";
  }
}

function resolve(choice: ThemeChoice): "dark" | "light" {
  if (choice !== "system") return choice;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function apply(choice: ThemeChoice) {
  const t = resolve(choice);
  document.documentElement.dataset.theme = t;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", THEME_COLOR[t]));
}

let watching = false;
function watchSystem() {
  if (watching || typeof window === "undefined") return;
  watching = true;
  window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
    if (read() === "system") apply("system");
  });
}

export function setTheme(choice: ThemeChoice) {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    /* private mode: still apply for this visit */
  }
  apply(choice);
  listeners.forEach((l) => l());
}

export function useTheme(): ThemeChoice {
  watchSystem();
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => "dark",
  );
}
