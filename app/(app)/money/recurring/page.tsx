import type { Metadata } from "next";
import { MoneyTabs } from "@/components/money/bits";
import { PageHeader } from "@/components/ui";
import RecurringView from "./RecurringView";

export const metadata: Metadata = { title: "Recurring" };

export default function RecurringPage() {
  return (
    <>
      <PageHeader kicker="Posts itself every month" title="Recurring" />
      <MoneyTabs />
      <RecurringView />
    </>
  );
}
