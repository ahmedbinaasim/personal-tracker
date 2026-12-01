import type { MetadataRoute } from "next";
import { OWNER } from "@/lib/owner";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jo Hoga Dekha Jayega",
    short_name: "Jo Hoga",
    description: `${OWNER ? `${OWNER}'s money` : "Money"}, body, routine, goals, reading and focus, in one place.`,
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#050d0a",
    theme_color: "#050d0a",
    icons: [
      { src: "/icons/fox-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/fox-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/fox-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
