import React from "react"
import type { Metadata } from 'next'
import { Instrument_Sans, IBM_Plex_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

const instrumentSans = Instrument_Sans({ 
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: '--font-instrument'
});

const ibmPlexMono = IBM_Plex_Mono({ 
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: '--font-ibm-plex-mono'
});

export const metadata: Metadata = {
  title: 'Quinox — Automated Coding Task Factory CLI',
  description: 'Quinox transforms colinhacks/zod (v4.6.7) into structured, testable, Harbor 0.25.0 benchmark-ready feature-development task packages.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`${instrumentSans.variable} ${ibmPlexMono.variable} font-sans antialiased`}>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
