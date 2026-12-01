import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces } from "next/font/google";
import "./globals.css";
import { OWNER } from "@/lib/owner";
import { THEME_SCRIPT } from "@/lib/themeScript";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: { default: "Jo Hoga Dekha Jayega", template: "%s · Jo Hoga" },
  description: `${OWNER ? `${OWNER}'s money` : "Money"}, body, routine, goals, reading and focus, in one place.`,
  applicationName: "Jo Hoga",
  appleWebApp: { capable: true, title: "Jo Hoga", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/icons/fox-32.png", sizes: "32x32" }, { url: "/icons/fox-192.png", sizes: "192x192" }], apple: "/icons/fox-180.png" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#050d0a",
  colorScheme: "dark light",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${figtree.variable} ${fraunces.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">
        <div aria-hidden className="status-band" />
        {children}
      </body>
    </html>
  );
}
