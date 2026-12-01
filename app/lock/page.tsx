import type { Metadata } from "next";
import { Suspense } from "react";
import { Ridges } from "@/components/shell/Chrome";
import { ownersOrYour } from "@/lib/owner";
import LockForm from "./LockForm";

export const metadata: Metadata = { title: "Unlock" };

export default function LockPage() {
  return (
    <>
      <Ridges />
      <main className="mx-auto flex min-h-dvh w-full max-w-[26rem] flex-col justify-center px-5 py-10">
        <p className="label">{ownersOrYour}</p>
        <h1 className="display text-[44px] leading-[1.02]">Jo Hoga Dekha Jayega</h1>
        <p className="mt-3 text-[15px] text-dim">Enter your access token to unlock this device. You&apos;ll stay signed in for six months.</p>
        <Suspense>
          <LockForm />
        </Suspense>
      </main>
    </>
  );
}
