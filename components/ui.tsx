"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import type { ApiError } from "@/lib/client/api";

/* ---------------- Icons (one stroke style everywhere) ---------------- */

type IconProps = { className?: string; size?: number };
const S = ({ size = 22, className, children }: IconProps & { children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
    {children}
  </svg>
);

export const Icon = {
  home: (p: IconProps) => <S {...p}><path d="M4 11.2 12 4.5l8 6.7V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1v-7.8Z" /></S>,
  routine: (p: IconProps) => <S {...p}><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12.3 2.4 2.4 4.6-4.9" /></S>,
  money: (p: IconProps) => <S {...p}><path d="M4 7.5h14.5a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18V7.5Z" /><path d="M4 7.5 15.5 4.6a1 1 0 0 1 1.2 1v1.9" /><circle cx="16" cy="13.5" r="1.2" /></S>,
  body: (p: IconProps) => <S {...p}><path d="M3 12h4l2.5-6 4 12 2.5-6H21" /></S>,
  more: (p: IconProps) => <S {...p}><circle cx="6" cy="12" r="1.3" /><circle cx="12" cy="12" r="1.3" /><circle cx="18" cy="12" r="1.3" /></S>,
  goals: (p: IconProps) => <S {...p}><path d="M5 21V4" /><path d="M5 4.5h11l-2 3.5 2 3.5H5" /></S>,
  reading: (p: IconProps) => <S {...p}><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15.5H5.5A1.5 1.5 0 0 1 4 18V5.5Z" /><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15.5h5.5A1.5 1.5 0 0 0 20 18V5.5Z" /></S>,
  focus: (p: IconProps) => <S {...p}><circle cx="12" cy="13" r="7.5" /><path d="M12 9v4l2.5 2M10 2.5h4" /></S>,
  fox: (p: IconProps) => <S {...p}><path d="M4 4l3.5 5.5M20 4l-3.5 5.5" /><path d="M4 4l1 9 7 7 7-7 1-9-6 4.5h-4L4 4Z" /><path d="M10 13.5h.01M14 13.5h.01" /></S>,
  settings: (p: IconProps) => <S {...p}><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5" /></S>,
  plus: (p: IconProps) => <S {...p}><path d="M12 5v14M5 12h14" /></S>,
  minus: (p: IconProps) => <S {...p}><path d="M5 12h14" /></S>,
  close: (p: IconProps) => <S {...p}><path d="M6 6l12 12M18 6 6 18" /></S>,
  left: (p: IconProps) => <S {...p}><path d="m15 6-6 6 6 6" /></S>,
  right: (p: IconProps) => <S {...p}><path d="m9 6 6 6-6 6" /></S>,
  down: (p: IconProps) => <S {...p}><path d="m6 9 6 6 6-6" /></S>,
  up: (p: IconProps) => <S {...p}><path d="m6 15 6-6 6 6" /></S>,
  copy: (p: IconProps) => <S {...p}><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" /></S>,
  trash: (p: IconProps) => <S {...p}><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" /></S>,
  edit: (p: IconProps) => <S {...p}><path d="M4 20h4L19 9l-4-4L4 16v4Z" /></S>,
  flame: (p: IconProps) => <S {...p}><path d="M12 3c.5 3.2 4.5 5.1 4.5 9.6A4.5 4.5 0 0 1 12 17a4.5 4.5 0 0 1-4.5-4.4c0-1.7.8-2.8 1.7-3.8.2 1.2.9 2 1.8 2.3C11 8.6 11 5.5 12 3Z" /></S>,
  lock: (p: IconProps) => <S {...p}><rect x="5" y="10.5" width="14" height="9.5" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></S>,
  download: (p: IconProps) => <S {...p}><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14" /></S>,
  share: (p: IconProps) => <S {...p}><path d="M12 15V4m-4 4 4-4 4 4" /><path d="M6 12v7a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-7" /></S>,
  pause: (p: IconProps) => <S {...p}><path d="M9 6v12M15 6v12" /></S>,
  play: (p: IconProps) => <S {...p}><path d="M8 5.5v13l10-6.5-10-6.5Z" /></S>,
  stop: (p: IconProps) => <S {...p}><rect x="6.5" y="6.5" width="11" height="11" rx="1.5" /></S>,
  check: (p: IconProps) => <S {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></S>,
  offline: (p: IconProps) => <S {...p}><path d="M3 3l18 18M8.5 16.5a5 5 0 0 1 7 0M5 13a10 10 0 0 1 4-2.5M15 10.5A10 10 0 0 1 19 13M12 20h.01" /></S>,
};

/* ---------------- Ticks, bars, rings ---------------- */

export function Tick({ on }: { on: boolean }) {
  return (
    <span className="tick" data-on={on}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ stroke: "var(--night)" }} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}

export function Bar({ value, tone }: { value: number; tone?: "gold" }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className="bar" data-tone={tone} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Ring({
  size,
  stroke,
  progress,
  tone = "glow",
  children,
}: {
  size: number;
  stroke: number;
  progress: number;
  tone?: "glow" | "gold";
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, progress));
  const color = tone === "gold" ? "var(--gold)" : "var(--glow)";
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: "var(--track)" }} strokeWidth={stroke} />
        <circle
          className="ring-arc"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          style={{ stroke: color, filter: p > 0 ? `drop-shadow(0 0 6px ${tone === "gold" ? "rgba(201,169,97,.55)" : "rgba(137,207,240,.55)"})` : undefined }}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p)}
        />
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}

/* ---------------- Page chrome ---------------- */

export function PageHeader({ kicker, title, right }: { kicker?: ReactNode; title: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-4 pb-6 pt-2">
      <div className="min-w-0">
        {kicker && <p className="label mb-0.5">{kicker}</p>}
        <h1 className="display text-[36px] leading-[1.02]">{title}</h1>
      </div>
      {right}
    </header>
  );
}

export function Section({ title, right, children, className = "" }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mt-8 ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex items-baseline justify-between gap-3 px-1">
          {title && <h2 className="display text-[20px]">{title}</h2>}
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="panel px-5 py-8 text-center">
      <p className="display text-[19px]">{title}</p>
      {children && <p className="mx-auto mt-1.5 max-w-[34ch] text-[14px] text-dim">{children}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function Skeleton({ rows = [96, 220, 120] }: { rows?: number[] }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      {rows.map((h, i) => (
        <div key={i} className="skeleton" style={{ height: h }} />
      ))}
    </div>
  );
}

export function ErrorPanel({ error, onRetry }: { error: ApiError | Error | null; onRetry: () => void }) {
  const offline = (error as ApiError | null)?.status === null;
  return (
    <div role="alert" className="panel px-5 py-8 text-center">
      <p className="display text-[19px]">{offline ? "No connection" : "Couldn't load this"}</p>
      <p className="mx-auto mt-1.5 max-w-[34ch] text-[14px] text-dim">
        {offline ? "Check your connection, then try again." : error?.message || "The server didn't answer properly."}
      </p>
      <button type="button" className="btn mt-4" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

type Loadable = { status: "idle" | "loading" | "ready" | "error"; error: ApiError | null; reload: () => void };

/** Skeleton while the first load runs, an error panel if it fails, the content once ready. */
export function Loaded({ from, children, skeleton }: { from: Loadable[]; children: () => ReactNode; skeleton?: number[] }) {
  const failed = from.find((s) => s.status === "error");
  if (failed) return <ErrorPanel error={failed.error} onRetry={() => from.forEach((s) => s.status === "error" && s.reload())} />;
  if (from.some((s) => s.status !== "ready")) return <Skeleton rows={skeleton} />;
  return <>{children()}</>;
}

/* ---------------- Inputs ---------------- */

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[14px] font-medium">
        {label}
      </label>
      {children(id)}
      {error ? (
        <p className="mt-1.5 text-[13px] text-clay" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px] text-dim">{hint}</p>
      ) : null}
    </div>
  );
}

export function Stepper({ value, onChange, min = 0, max = 99, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; label: string }) {
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" className="btn h-11 w-11 min-h-0 px-0" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Icon.minus size={18} />
      </button>
      <span className="display w-10 text-center text-[24px]" aria-live="polite">
        {value}
      </span>
      <button type="button" className="btn h-11 w-11 min-h-0 px-0" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Icon.plus size={18} />
      </button>
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-[14px] border border-ridge bg-night/60 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-[40px] flex-1 rounded-[10px] px-3 text-[14px] font-medium transition-colors ${value === o.value ? "bg-phthalo text-ink shadow-[inset_0_0_0_1px_rgba(137,207,240,.35)]" : "text-dim hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Bottom sheet ---------------- */

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.querySelector<HTMLElement>("input,select,textarea,button")?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/60 [animation:fade-in_.2s_ease-out]" onClick={onClose} />
      <div
        ref={ref}
        className="glass relative max-h-[88dvh] w-full max-w-[34rem] overflow-y-auto rounded-b-none px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3 [animation:sheet-in_.28s_cubic-bezier(.22,1,.36,1)]"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ridge" aria-hidden />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="display text-[24px]">{title}</h2>
          <button type="button" className="btn btn-ghost h-10 w-10 min-h-0 px-0 text-dim" aria-label="Close" onClick={onClose}>
            <Icon.close size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
