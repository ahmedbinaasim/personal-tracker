"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Switches between the daily log and fasting, both part of Body. */
export default function BodyTabs() {
  const path = usePathname();
  const tabs = [
    { href: "/body", label: "Daily log" },
    { href: "/body/fast", label: "Fasting" },
  ];
  return (
    <nav aria-label="Body" className="mb-6 flex gap-1 rounded-[14px] border border-ridge bg-night/60 p-1">
      {tabs.map((t) => {
        const on = path === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`grid min-h-[40px] flex-1 place-items-center rounded-[10px] text-[14px] font-medium transition-colors ${on ? "bg-phthalo text-ink shadow-[inset_0_0_0_1px_rgba(137,207,240,.35)]" : "text-dim hover:text-ink"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
