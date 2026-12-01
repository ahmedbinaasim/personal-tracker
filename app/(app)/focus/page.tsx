import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import FocusView from "./FocusView";

export const metadata: Metadata = { title: "Focus" };

export default function FocusPage() {
  return (
    <>
      <PageHeader kicker="Deep work" title="Focus" />
      <FocusView />
    </>
  );
}
