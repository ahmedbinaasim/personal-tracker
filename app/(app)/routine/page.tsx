import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import RoutineView from "./RoutineView";

export const metadata: Metadata = { title: "Routine" };

export default function RoutinePage() {
  return (
    <>
      <PageHeader kicker="The whiteboard" title="Routine" />
      <RoutineView />
    </>
  );
}
