"use client";

import { useSyncExternalStore } from "react";

export interface Toast {
  id: number;
  tone: "info" | "error" | "success";
  message: string;
  action?: { label: string; run: () => void };
  ms: number;
}

let toasts: Toast[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function toast(message: string, opts: Partial<Omit<Toast, "id" | "message">> = {}): number {
  const t: Toast = { id: ++seq, tone: opts.tone ?? "info", message, action: opts.action, ms: opts.ms ?? (opts.action ? 6000 : 3500) };
  toasts = [...toasts.slice(-2), t];
  emit();
  setTimeout(() => dismiss(t.id), t.ms);
  return t.id;
}

export function dismiss(id: number) {
  const next = toasts.filter((t) => t.id !== id);
  if (next.length !== toasts.length) {
    toasts = next;
    emit();
  }
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => toasts,
    () => toasts,
  );
}
