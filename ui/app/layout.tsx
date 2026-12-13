import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Instrument_Sans, Newsreader, IBM_Plex_Mono } from "next/font/google";
import { SiteShell } from "@/components/quinox/site-shell";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Quinox — Automated Coding Task Factory CLI",
    template: "%s · Quinox CLI",
  },
  description:
    "Quinox transforms pinned colinhacks/zod (v4.6.7) checkouts into structured, Docker-validated Harbor 0.25.0 coding benchmark tasks with nop, oracle, and semantic mutation verification.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${newsreader.variable} ${ibmPlexMono.variable}`}
    >
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
