import type { Metadata } from "next";
import FoxView from "./FoxView";

export const metadata: Metadata = { title: "The Fox" };

export default function FoxPage() {
  return <FoxView />;
}
