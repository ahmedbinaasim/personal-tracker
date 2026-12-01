import type { Metadata } from "next";
import { MoneyTabs } from "@/components/money/bits";
import { PageHeader } from "@/components/ui";
import LoansView from "./LoansView";

export const metadata: Metadata = { title: "Loans" };

export default function LoansPage() {
  return (
    <>
      <PageHeader kicker="Owed to you, and owed by you" title="Loans" />
      <MoneyTabs />
      <LoansView />
    </>
  );
}
