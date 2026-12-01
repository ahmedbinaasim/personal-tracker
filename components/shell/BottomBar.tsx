"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon, Sheet } from "@/components/ui";
import { OWNER } from "@/lib/owner";

const TABS = [
  { href: "/home", label: "Home", icon: Icon.home },
  { href: "/routine", label: "Routine", icon: Icon.routine },
  { href: "/money", label: "Money", icon: Icon.money },
  { href: "/body", label: "Body", icon: Icon.body },
] as const;

export const MORE = [
  { href: "/goals", label: "Goals", hint: "Plans and their steps", icon: Icon.goals },
  { href: "/reading", label: "Reading", hint: "Books and podcasts", icon: Icon.reading },
  { href: "/focus", label: "Focus", hint: "Deep work timer", icon: Icon.focus },
  { href: "/fox", label: "The Fox", hint: OWNER ? `${OWNER} is The Fox` : "You are The Fox", icon: Icon.fox },
  { href: "/settings", label: "Settings", hint: "Goals, export, lock", icon: Icon.settings },
] as const;

const active = (path: string, href: string) => path === href || path.startsWith(href + "/");

export default function BottomBar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const moreActive = MORE.some((m) => active(path, m.href));
  const tab = (on: boolean) =>
    `flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[18px] text-[11.5px] font-medium transition-colors ${on ? "bg-phthalo/80 text-glow" : "text-dim hover:text-ink"}`;
  return (
    <>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="glass mx-auto grid max-w-[30rem] grid-cols-5 rounded-[24px] px-1.5 py-1.5">
          {TABS.map(({ href, label, icon: I }) => {
            const on = active(path, href);
            return (
              <Link key={href} href={href} aria-current={on ? "page" : undefined} className={tab(on)}>
                <I size={22} />
                {label}
              </Link>
            );
          })}
          <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className={tab(moreActive)}>
            <Icon.more size={22} />
            More
          </button>
        </div>
      </nav>
      <Sheet open={open} onClose={() => setOpen(false)} title="More">
        <ul className="space-y-2">
          {MORE.map(({ href, label, hint, icon: I }) => (
            <li key={href}>
              <Link
                href={href}
                onClick={() => setOpen(false)}
                aria-current={active(path, href) ? "page" : undefined}
                className="panel flex min-h-[64px] items-center gap-4 px-4 transition-colors hover:border-glow/40"
              >
                <span className="grid h-10 w-10 place-items-center rounded-full bg-phthalo text-glow">
                  <I size={21} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[16px] font-semibold">{label}</span>
                  <span className="block text-[13px] text-dim">{hint}</span>
                </span>
                <Icon.right size={18} className="text-faint" />
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
