import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import ReadingView from "./ReadingView";

export const metadata: Metadata = { title: "Reading" };

export default function ReadingPage() {
  return (
    <>
      <PageHeader kicker="Books and podcasts" title="Reading" />
      <ReadingView />
    </>
  );
}
