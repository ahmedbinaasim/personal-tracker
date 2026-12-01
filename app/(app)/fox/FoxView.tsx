"use client";

import { useCallback, useRef, useState } from "react";
import Fox from "@/components/fox/Fox";
import { OWNER } from "@/lib/owner";

const TRAITS = [
  "Maps it out in silence first",
  "Watches from the edge",
  "Follows the newer scent",
  "Trust is earned over time",
  "Fixes it before speaking",
];

/** Full-screen fox: it revolves on its own; drag to spin it, tap it for the next trait. */
export default function FoxView() {
  const [trait, setTrait] = useState<{ text: string; n: number } | null>(null);
  const idx = useRef(-1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onTap = useCallback(() => {
    idx.current = (idx.current + 1) % TRAITS.length;
    setTrait({ text: TRAITS[idx.current], n: Date.now() });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setTrait(null), 4200);
  }, []);

  return (
    <div className="fixed inset-0 -z-0 flex flex-col">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_52%_at_50%_34%,var(--fox-aura)_0%,transparent_70%)]" />
      <div className="relative min-h-0 flex-1 pt-[env(safe-area-inset-top)]">
        <Fox spin={0.32} onTap={onTap} />
        <p
          key={trait?.n}
          aria-live="polite"
          className={`pointer-events-none absolute inset-x-4 top-[max(1.5rem,env(safe-area-inset-top))] text-center font-display text-[24px] italic leading-tight [text-shadow:0_0_22px_rgba(137,207,240,.55)] transition-opacity duration-500 ${trait ? "opacity-100 [animation:toast-in_.45s_cubic-bezier(.2,.8,.2,1)]" : "opacity-0"}`}
        >
          {trait?.text ?? ""}
        </p>
      </div>
      <section className="glass relative mx-auto mb-[calc(7rem+env(safe-area-inset-bottom))] w-[calc(100%-2rem)] max-w-[34rem] px-6 py-5 text-center">
        <p className="font-display text-[16px] italic tracking-wide text-glow">{OWNER ? `${OWNER} is` : "You are"}</p>
        <h1 className="display mt-0.5 text-[48px] leading-none [text-shadow:0_0_34px_rgba(137,207,240,.35)]">The Fox</h1>
        <ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[16px] font-medium">
          <li>Quiet mapper</li>
          <li>Edge watcher</li>
          <li>Slow to trust</li>
        </ul>
        <p className="mx-auto mt-3 max-w-[34ch] font-display text-[17px] italic leading-snug text-dim">Goes quiet, reads the whole field, then follows whatever is newest.</p>
      </section>
    </div>
  );
}
