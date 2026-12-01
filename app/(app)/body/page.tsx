import type { Metadata } from "next";
import BodyTabs from "@/components/BodyTabs";
import { PageHeader } from "@/components/ui";
import BodyView from "./BodyView";

export const metadata: Metadata = { title: "Body" };

export default function BodyPage() {
  return (
    <>
      <PageHeader kicker="Weight loss" title="Body" />
      <BodyTabs />
      <BodyView />
    </>
  );
}
