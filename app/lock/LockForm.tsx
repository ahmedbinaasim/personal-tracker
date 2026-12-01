"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";
import { api, ApiError } from "@/lib/client/api";

/** Only same-site paths, so a crafted link can't bounce the user elsewhere after unlocking. */
function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/lock")) return "/home";
  return raw;
}

export default function LockForm() {
  const next = safeNext(useSearchParams().get("next"));
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [waitUntil, setWaitUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!waitUntil) return;
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= waitUntil) setWaitUntil(null);
    }, 1000);
    return () => clearInterval(id);
  }, [waitUntil]);

  const secondsLeft = waitUntil ? Math.max(0, Math.ceil((waitUntil - now) / 1000)) : 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || waitUntil) return;
    setBusy(true);
    setError(null);
    try {
      await api("POST", "/api/auth/login", { token: token.trim() }, { handle401: false });
      window.location.assign(next);
    } catch (err) {
      const e2 = err as ApiError;
      if (e2.code === "too_many_attempts") {
        setWaitUntil(Date.now() + Number(e2.details.retryAfter ?? 900) * 1000);
        setError("Too many wrong tries.");
      } else if (e2.code === "wrong_token") {
        const left = Number(e2.details.attemptsLeft ?? 0);
        setError(left > 0 ? `That token didn't work. ${left} ${left === 1 ? "try" : "tries"} left before a short wait.` : "That token didn't work.");
      } else {
        setError(e2.status === null ? "Can't reach the server. Check your connection and try again." : e2.message);
      }
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="glass mt-8 space-y-4 p-5" noValidate>
      <div>
        <label htmlFor="token" className="mb-1.5 block text-[14px] font-medium">
          Access token
        </label>
        <input
          id="token"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          className="field"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? "token-error" : undefined}
        />
        {/* A hidden username lets password managers file the token under this app. */}
        <input type="text" name="username" autoComplete="username" value="owner" readOnly hidden />
        {error && (
          <p id="token-error" role="alert" className="mt-2 text-[13.5px] text-clay">
            {error}
            {waitUntil ? ` Try again in ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}.` : ""}
          </p>
        )}
      </div>
      <button type="submit" className="btn btn-primary w-full" disabled={busy || !token.trim() || !!waitUntil}>
        <Icon.lock size={18} />
        {busy ? "Unlocking…" : "Unlock"}
      </button>
    </form>
  );
}
