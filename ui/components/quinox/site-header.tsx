"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, Search, Terminal, X } from "lucide-react";
import { PROJECT_META } from "@/lib/quinox-data";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Overview", href: "/" },
  { label: "Tasks", href: "/tasks", badge: "8" },
  { label: "Validation", href: "/validation" },
  { label: "CLI & API", href: "/cli" },
];

interface SiteHeaderProps {
  onOpenCommandPalette: () => void;
}

export function SiteHeader({ onOpenCommandPalette }: SiteHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 h-16 flex items-center justify-between gap-4">
        {/* Brand Identity */}
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 group"
            aria-label="Quinox Home"
          >
            <span
              className="w-7 h-7 rounded-md bg-foreground text-background flex items-center justify-center font-mono text-xs font-semibold tracking-tight transition-transform duration-150 group-hover:scale-[1.03]"
              aria-hidden="true"
            >
              Qx
            </span>
            <span className="flex items-baseline gap-2">
              <span className="font-semibold text-[15px] tracking-[-0.02em] text-foreground">
                Quinox
              </span>
              <span className="hidden sm:inline font-mono text-[11px] text-muted-foreground">
                v{PROJECT_META.version}
              </span>
            </span>
          </Link>

          {/* Primary Desktop Navigation */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors duration-150",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  )}
                >
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span
                      className={cn(
                        "font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-sm",
                        active
                          ? "bg-foreground text-background"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Utility & CTA Cluster */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Search tasks and CLI commands"
            className="control-press hidden sm:inline-flex items-center gap-3 h-9 px-3 rounded-md border border-border bg-card text-xs text-muted-foreground hover:text-foreground hover:border-border-strong cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Search tasks, commands…</span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-secondary border border-border text-muted-foreground">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open command search"
            className="sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-border bg-card text-foreground cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>

          <a
            href={PROJECT_META.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="hidden lg:inline-flex items-center gap-1 h-9 px-3 rounded-md text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/70 transition-colors"
          >
            <span>GitHub</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>

          <Link
            href="/cli"
            className="control-press hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-foreground text-background text-xs font-medium hover:bg-foreground/90"
          >
            <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Run CLI</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md border border-border bg-card text-foreground cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Accessible Mobile Navigation Panel */}
      {mobileOpen ? (
        <div
          id="mobile-nav-drawer"
          className="md:hidden border-t border-border bg-background px-5 py-5 space-y-4"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between px-3 py-2.5 rounded-md text-sm font-medium",
                    active
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  )}
                >
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className="font-mono text-xs px-1.5 py-0.5 rounded-sm bg-muted text-foreground">
                      {item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-border flex flex-col gap-2">
            <Link
              href="/cli"
              className="control-press inline-flex items-center justify-center gap-2 h-11 rounded-md bg-foreground text-background text-sm font-medium"
            >
              <Terminal className="w-4 h-4" aria-hidden="true" />
              <span>Open CLI Workbench</span>
            </Link>
            <a
              href={PROJECT_META.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 h-11 rounded-md border border-border bg-card text-foreground text-sm font-medium"
            >
              <span>View on GitHub</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : null}
    </header>
  );
}
