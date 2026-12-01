import type { Metadata } from "next";
import { MoneyTabs } from "@/components/money/bits";
import { PageHeader } from "@/components/ui";
import MonthView from "./MonthView";

export const metadata: Metadata = { title: "Month" };

export default function MonthPage() {
  return (
    <>
      <PageHeader kicker="Where it went" title="Month" />
      <MoneyTabs />
      <MonthView />
    </>
  );
}
