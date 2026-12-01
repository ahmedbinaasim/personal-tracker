import type { Metadata } from "next";
import BodyTabs from "@/components/BodyTabs";
import { PageHeader } from "@/components/ui";
import FastView from "./FastView";

export const metadata: Metadata = { title: "Fasting" };

export default function FastPage() {
  return (
    <>
      <PageHeader kicker="Intermittent fasting" title="Body" />
      <BodyTabs />
      <FastView />
    </>
  );
}
