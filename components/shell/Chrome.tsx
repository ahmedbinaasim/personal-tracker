"use client";

import { useEffect } from "react";
import { Icon } from "@/components/ui";
import { useOffline } from "@/lib/client/connectivity";
import { dismiss, useToasts } from "@/lib/client/toast";
import { markUpdateReady, reloadApp, setRegistration, useUpdateState } from "@/lib/client/updates";

/** The fox's mountain ridges, faint behind every screen. Decorative only. */
export function Ridges() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[46vh]">
      <div className="absolute inset-x-0 bottom-0 h-full bg-[var(--ridge-1)] opacity-40 [clip-path:polygon(0_46%,9%_30%,17%_41%,28%_18%,37%_36%,46%_24%,57%_40%,66%_14%,76%_34%,86%_22%,94%_38%,100%_28%,100%_100%,0_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[70%] bg-[var(--ridge-2)] opacity-60 [clip-path:polygon(0_30%,8%_44%,19%_20%,30%_42%,41%_26%,52%_46%,63%_28%,72%_44%,83%_18%,92%_40%,100%_26%,100%_100%,0_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[42%] bg-[var(--ridge-3)] [clip-path:polygon(0_40%,12%_22%,24%_44%,36%_28%,50%_48%,62%_26%,74%_46%,88%_24%,100%_42%,100%_100%,0_100%)]" />
    </div>
  );
}

export function Toaster() {
  const toasts = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(10.75rem+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === "error" ? "alert" : "status"}
          className={`glass pointer-events-auto flex w-full max-w-[28rem] items-center gap-3 rounded-[16px] px-4 py-3 [animation:toast-in_.22s_cubic-bezier(.22,1,.36,1)] ${t.tone === "error" ? "!border-clay/50" : ""}`}
        >
          <span className={`min-w-0 flex-1 text-[14.5px] ${t.tone === "error" ? "text-clay" : ""}`}>{t.message}</span>
          {t.action && (
            <button
              type="button"
              className="min-h-[36px] rounded-[10px] px-3 text-[14px] font-semibold text-glow hover:bg-phthalo"
              onClick={() => {
                dismiss(t.id);
                t.action!.run();
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export function OfflineBanner() {
  const offline = useOffline();
  if (!offline) return null;
  return (
    <div role="status" className="sticky top-[max(0.5rem,env(safe-area-inset-top))] z-30 mb-4 flex items-center gap-3 rounded-[14px] border border-clay/40 bg-[var(--offline-bg)] px-4 py-2.5 text-[14px] backdrop-blur">
      <Icon.offline size={18} className="flex-none text-clay" />
      <span>You&apos;re offline. You can look around, but changes won&apos;t save until you reconnect.</span>
    </div>
  );
}

/** Registers the service worker and shows a slim banner when a new build has taken over. */
export function RegisterSW() {
  const { ready } = useUpdateState();
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const hadController = !!navigator.serviceWorker.controller;
    const onControllerChange = () => {
      if (hadController) markUpdateReady();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    let registration: ServiceWorkerRegistration | undefined;
    navigator.serviceWorker
      .register("/sw.js")
      .then((r) => {
        registration = r;
        setRegistration(r);
      })
      .catch(() => undefined);
    const onVisible = () => {
      if (document.visibilityState === "visible") void registration?.update().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  if (!ready) return null;
  return (
    <div role="status" className="glass fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[70] mx-auto flex w-[calc(100%-2rem)] max-w-[28rem] items-center justify-between gap-3 rounded-[16px] px-4 py-2.5">
      <span className="text-[14px]">A new version is ready</span>
      <button type="button" className="min-h-[36px] rounded-[10px] px-3 text-[14px] font-semibold text-glow hover:bg-phthalo" onClick={reloadApp}>
        Reload
      </button>
    </div>
  );
}
