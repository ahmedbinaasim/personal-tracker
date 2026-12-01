"use client";

import dynamic from "next/dynamic";
import type { FoxProps } from "./FoxScene";

/** three.js only loads on screens that show the fox, and only in the browser. */
const FoxScene = dynamic(() => import("./FoxScene"), {
  ssr: false,
  loading: () => <div className="fox-host fox-placeholder" aria-hidden />,
});

export default function Fox(props: FoxProps) {
  return <FoxScene {...props} />;
}
