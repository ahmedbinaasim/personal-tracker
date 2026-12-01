import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import GoalsView from "./GoalsView";

export const metadata: Metadata = { title: "Goals" };

export default function GoalsPage() {
  return (
    <>
      <PageHeader kicker="Plans and their steps" title="Goals" />
      <GoalsView />
    </>
  );
}
