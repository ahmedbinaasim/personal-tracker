"use client";

import type { ReactNode } from "react";
import { Ring } from "@/components/ui";
import Fox from "./Fox";

/** A progress ring with the revolving fox inside: shared by fasting and focus. */
export default function FoxRing({ progress, tone, size = 300, children }: { progress: number; tone?: "glow" | "gold"; size?: number; children?: ReactNode }) {
  const inner = size - 46;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <Ring size={size} stroke={10} progress={progress} tone={tone}>
        <div className="overflow-hidden rounded-full" style={{ width: inner, height: inner }}>
          <Fox spin={0.45} interactive={false} ambient={false} label="The fox" />
        </div>
      </Ring>
      {children}
    </div>
  );
}
