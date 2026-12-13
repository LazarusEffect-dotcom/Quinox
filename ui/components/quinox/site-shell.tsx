"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import { CommandPalette } from "./command-palette";
import { InteractiveDotField } from "./interactive-dot-field";

interface SiteShellProps {
  children: ReactNode;
}

export function SiteShell({ children }: SiteShellProps) {
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="relative isolate min-h-screen flex flex-col bg-background text-foreground">
      <InteractiveDotField />

      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <SiteHeader onOpenCommandPalette={() => setPaletteOpen(true)} />

      <main id="main-content" className="relative z-10 flex-1">
        {children}
      </main>

      <SiteFooter />

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
