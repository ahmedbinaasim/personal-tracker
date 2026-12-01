import type { Metadata } from "next";
import { MoneyTabs } from "@/components/money/bits";
import { PageHeader } from "@/components/ui";
import OverviewView from "./OverviewView";

export const metadata: Metadata = { title: "Money" };

export default function MoneyPage() {
  return (
    <>
      <PageHeader kicker="HBL and Meezan" title="Money" />
      <MoneyTabs />
      <OverviewView />
    </>
  );
}
