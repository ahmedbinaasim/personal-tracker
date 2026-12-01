"use client";

/**
 * Best-effort notifications. They show while the app is open or in the background; there is
 * no push server, so a fully closed app stays silent (agreed in the spec).
 */

export async function askNotificationPermission(): Promise<void> {
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "default") await Notification.requestPermission();
  } catch {
    /* some browsers throw outside a user gesture; nothing to do */
  }
}

/** Shows a notification at most once per `key` on this device. */
export async function notifyOnce(key: string, title: string, body: string, url: string): Promise<void> {
  try {
    if (localStorage.getItem(`jh:notified:${key}`)) return;
    localStorage.setItem(`jh:notified:${key}`, "1");
  } catch {
    /* storage blocked: still try to notify */
  }
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, { body, icon: "/icons/fox-192.png", badge: "/icons/fox-192.png", tag: key, data: { url } });
    else new Notification(title, { body, icon: "/icons/fox-192.png", tag: key });
  } catch {
    /* notification blocked or unsupported */
  }
}

/** A soft three-note chime, generated so there is no audio file to load. */
export function chime(): void {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      const t = ctx.currentTime + i * 0.22;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.25, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1.2);
    });
    setTimeout(() => void ctx.close(), 2000);
  } catch {
    /* audio unavailable */
  }
}
