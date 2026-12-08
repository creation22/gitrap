import type { Metadata, Viewport } from "next";
import "./globals.css";
import { wrapYear } from "@/lib/github";

const year = wrapYear();

export const metadata: Metadata = {
  title: `gitrap: your github ${year}, rapped back to you`,
  description: `type a github username. get your numbers, your streak, your languages, four verses of rap written from your commit log, a roast, and the odds on where you land in ${year + 1}. no login.`,
  openGraph: {
    title: `gitrap: your github ${year}, rapped back to you`,
    description: "your year on github, read back to you in bars. no login, public data only.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#fafafa",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
