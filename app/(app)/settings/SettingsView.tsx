"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Field, Icon, Loaded, Section, Segmented, Stepper } from "@/components/ui";
import { api } from "@/lib/client/api";
import { isOffline } from "@/lib/client/connectivity";
import { updateSettings, useSettings } from "@/lib/client/settings";
import { setTheme, useTheme, type ThemeChoice } from "@/lib/client/theme";
import { toast } from "@/lib/client/toast";
import { checkForUpdates, reloadApp, useUpdateState } from "@/lib/client/updates";
import type { Settings } from "@/lib/schemas";

export default function SettingsView() {
  const s = useSettings();
  return (
    <>
      <Section title="Appearance">
        <AppearanceCard />
      </Section>
      <Section title="Body goals">
        <Loaded from={[s]} skeleton={[210]}>
          {() => <Goals key={`${s.settings.waterGoalL}-${s.settings.stepsGoal}`} settings={s.settings} />}
        </Loaded>
      </Section>
      <Section title="Money">
        <Link href="/money" className="panel flex min-h-[60px] items-center justify-between gap-3 px-5 py-4 transition-colors hover:border-glow/40">
          <span>
            <span className="block text-[15px] font-medium">Accounts and categories</span>
            <span className="mt-1 block text-[13px] leading-snug text-dim">Add accounts, set balances, rename or hide categories</span>
          </span>
          <Icon.right size={18} className="text-faint" />
        </Link>
      </Section>
      <Section title="Your data">
        <DataCard />
      </Section>
      <Section title="This device">
        <DeviceCard />
      </Section>
      <Section title="About">
        <AboutCard />
      </Section>
    </>
  );
}

function AppearanceCard() {
  const theme = useTheme();
  return (
    <div className="panel p-5">
      <Segmented<ThemeChoice>
        label="Theme"
        value={theme}
        onChange={setTheme}
        options={[
          { value: "dark", label: "Dark" },
          { value: "light", label: "Light" },
          { value: "system", label: "Phone" },
        ]}
      />
      <p className="mt-2.5 text-[13px] text-dim">{theme === "system" ? "Follows your phone's light or dark setting." : "Saved on this device."}</p>
    </div>
  );
}

function Goals({ settings }: { settings: Settings }) {
  const [water, setWater] = useState(String(settings.waterGoalL));
  const [steps, setSteps] = useState(String(settings.stepsGoal));

  const commitWater = () => {
    const v = Math.round(Number(water) * 4) / 4;
    if (!Number.isFinite(v) || v < 0.25 || v > 10) {
      toast("Water goal must be between 0.25 and 10 litres.", { tone: "error" });
      setWater(String(settings.waterGoalL));
      return;
    }
    if (v !== settings.waterGoalL) void updateSettings(settings, { waterGoalL: v }).then((ok) => ok && toast("Water goal saved"));
  };
  const commitSteps = () => {
    const v = Math.round(Number(steps.replace(/,/g, "")));
    if (!Number.isFinite(v) || v < 500 || v > 100_000) {
      toast("Steps goal must be between 500 and 100,000.", { tone: "error" });
      setSteps(String(settings.stepsGoal));
      return;
    }
    if (v !== settings.stepsGoal) void updateSettings(settings, { stepsGoal: v }).then((ok) => ok && toast("Steps goal saved"));
  };

  return (
    <div className="panel space-y-5 p-5">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Water per day" hint="Litres">
          {(id) => (
            <input id={id} className="field" inputMode="decimal" value={water} onChange={(e) => setWater(e.target.value)} onBlur={commitWater} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
          )}
        </Field>
        <Field label="Steps per day">
          {(id) => (
            <input id={id} className="field" inputMode="numeric" value={steps} onChange={(e) => setSteps(e.target.value)} onBlur={commitSteps} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
          )}
        </Field>
      </div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[14px] font-medium">Gym days per week</p>
          <p className="text-[13px] text-dim">A week with this many counts toward the streak.</p>
        </div>
        <Stepper label="gym days" value={settings.gymDaysPerWeek} min={1} max={7} onChange={(v) => void updateSettings(settings, { gymDaysPerWeek: v })} />
      </div>
      <div>
        <p className="mb-2 text-[14px] font-medium">Default fasting goal</p>
        <Segmented
          label="Default fasting goal"
          value={String(settings.fastGoalH)}
          options={[
            { value: "0", label: "None" },
            { value: "16", label: "16 h" },
            { value: "18", label: "18 h" },
            { value: "24", label: "24 h" },
          ]}
          onChange={(v) => void updateSettings(settings, { fastGoalH: Number(v) as Settings["fastGoalH"] })}
        />
      </div>
    </div>
  );
}

function DataCard() {
  const [busy, setBusy] = useState(false);
  async function exportAll() {
    if (isOffline()) return toast("You're offline. Connect to export.", { tone: "error" });
    setBusy(true);
    try {
      const res = await fetch("/api/export", { cache: "no-store" });
      // A full page load is intended here: the session cookie changed, so the proxy must see it.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (res.status === 401) return window.location.assign("/lock?next=/settings");
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "tracker-export.json";
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement("a"), { href: url, download: name });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      toast("Export downloaded");
    } catch {
      toast("Export failed. Try again in a moment.", { tone: "error", action: { label: "Try again", run: () => void exportAll() } });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="panel p-5">
      <p className="text-[14px] text-dim">Download everything you&apos;ve logged as one file. Keep a copy now and then: it&apos;s your backup.</p>
      <button type="button" className="btn mt-4 w-full" onClick={exportAll} disabled={busy}>
        <Icon.download size={18} />
        {busy ? "Preparing…" : "Export everything"}
      </button>
    </div>
  );
}

function DeviceCard() {
  const [installEvt, setInstallEvt] = useState<(Event & { prompt: () => Promise<void> }) | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as Event & { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", on);
    return () => window.removeEventListener("beforeinstallprompt", on);
  }, []);
  async function lock() {
    try {
      await api("POST", "/api/auth/logout", undefined, { handle401: false });
    } finally {
      // A full page load is intended here: the session cookie changed, so the proxy must see it.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/lock");
    }
  }
  return (
    <div className="panel space-y-3 p-5">
      {installEvt && (
        <button type="button" className="btn w-full" onClick={() => void installEvt.prompt()}>
          Install on this device
        </button>
      )}
      <button type="button" className="btn btn-danger w-full" onClick={lock}>
        <Icon.lock size={18} />
        Lock this device
      </button>
      <p className="text-[13px] text-dim">Locking signs this device out. You&apos;ll need your access token to get back in.</p>
    </div>
  );
}

function AboutCard() {
  const { ready, checking } = useUpdateState();
  const [result, setResult] = useState<"ready" | "current" | "unsupported" | null>(null);
  const message =
    ready || result === "ready"
      ? "A new version is ready."
      : result === "current"
        ? "You're on the latest version."
        : result === "unsupported"
          ? "Updates are checked automatically in the installed app."
          : null;
  return (
    <div className="panel space-y-3 p-5">
      {ready ? (
        <button type="button" className="btn btn-primary w-full" onClick={reloadApp}>
          Reload to update
        </button>
      ) : (
        <button type="button" className="btn w-full" disabled={checking} onClick={async () => setResult(await checkForUpdates())}>
          {checking ? "Checking…" : "Check for updates"}
        </button>
      )}
      {message && (
        <p role="status" className="text-[13px] text-dim">
          {message}
        </p>
      )}
    </div>
  );
}
