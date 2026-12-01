import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import SettingsView from "./SettingsView";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader kicker="Your app" title="Settings" />
      <SettingsView />
    </>
  );
}
