import type { Metadata } from "next";
import { MoneyTabs } from "@/components/money/bits";
import { PageHeader } from "@/components/ui";
import LedgerView from "./LedgerView";

export const metadata: Metadata = { title: "Ledger" };

export default function LedgerPage() {
  return (
    <>
      <PageHeader kicker="Every entry" title="Ledger" />
      <MoneyTabs />
      <LedgerView />
    </>
  );
}
