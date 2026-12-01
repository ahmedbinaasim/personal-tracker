"use client";

import { useEffect, useRef, useState } from "react";
import Fox from "@/components/fox/Fox";
import { useSettings } from "@/lib/client/settings";

const MIN_FOX_MS = 1200; // let the fox turn for a moment once it appears
const MAX_MS = 4000; // never hold the app longer than this

/**
 * Shown when the app opens: the fox spins while the first data loads, then the screen fades away.
 * It renders on the server too, so it is the first thing on screen. If scripts never run, a CSS
 * animation removes it after a few seconds so the app is never stuck behind it.
 */
export default function Splash() {
  const { status } = useSettings();
  const [phase, setPhase] = useState<"on" | "leaving" | "gone">("on");
  const host = useRef<HTMLDivElement>(null);
  const foxSeenAt = useRef<number | null>(null);
  const started = useRef(0);
  const dataDone = status === "ready" || status === "error";

  useEffect(() => {
    started.current = performance.now();
  }, []);

  useEffect(() => {
    if (phase !== "on") return;
    const id = setInterval(() => {
      const now = performance.now();
      const fox = host.current?.querySelector(".fox-host");
      if (foxSeenAt.current === null && (fox?.querySelector("canvas") || fox?.getAttribute("data-failed"))) foxSeenAt.current = now;
      const foxDone = foxSeenAt.current !== null && now - foxSeenAt.current >= MIN_FOX_MS;
      if ((dataDone && foxDone) || now - started.current >= MAX_MS) setPhase("leaving");
    }, 100);
    return () => clearInterval(id);
  }, [phase, dataDone]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const t = setTimeout(() => setPhase("gone"), 450);
    return () => clearTimeout(t);
  }, [phase]);

  if (phase === "gone") return null;
  return (
    <div
      ref={host}
      aria-hidden
      className={`splash fixed inset-0 z-[70] flex flex-col items-center justify-center bg-night transition-opacity duration-[450ms] ${phase === "leaving" ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <div className="h-[min(86vw,380px)] w-[min(86vw,380px)] [mask-image:radial-gradient(closest-side,#000_62%,transparent)]">
        <Fox spin={1.1} interactive={false} ambient={false} />
      </div>
      <p className="display mt-2 text-[26px] leading-none">Jo Hoga Dekha Jayega</p>
    </div>
  );
}
