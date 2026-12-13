"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FileCode2,
  Search,
  Terminal,
  X,
} from "lucide-react";
import { CLI_COMMANDS, TASKS } from "@/lib/quinox-data";
import { cn } from "@/lib/utils";

interface CommandItem {
  id: string;
  group: "Pages" | "Validated Tasks" | "CLI Commands";
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
}

const STATIC_PAGES: CommandItem[] = [
  {
    id: "page-home",
    group: "Pages",
    title: "Overview & Interactive Pipeline",
    subtitle: "Landing monograph, quickstart milestones, and architecture summary",
    href: "/",
  },
  {
    id: "page-tasks",
    group: "Pages",
    title: "Tasks Explorer",
    subtitle: "Search, filter, and sort all 8 Harbor 0.25.0 Zod task packages",
    href: "/tasks",
    badge: "8 tasks",
  },
  {
    id: "page-validation",
    group: "Pages",
    title: "Harbor Validation Dashboard",
    subtitle: "nop, oracle, and semantic mutation matrix + engineering log",
    href: "/validation",
    badge: "0.0 → 1.0",
  },
  {
    id: "page-cli",
    group: "Pages",
    title: "CLI Workbench & Publish API",
    subtitle: "Interactive flag builder and live local POST /api/v1/tasks receiver",
    href: "/cli",
    badge: "10 cmds",
  },
];

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const allItems = useMemo<CommandItem[]>(() => {
    const taskItems: CommandItem[] = TASKS.map((t) => ({
      id: `task-${t.id}`,
      group: "Validated Tasks",
      title: t.id,
      subtitle: `${t.title} · ${t.surface}`,
      href: `/tasks/${t.id}`,
      badge: `mut ${t.mutationReward}`,
    }));

    const cliItems: CommandItem[] = CLI_COMMANDS.map((c) => ({
      id: `cli-${c.id}`,
      group: "CLI Commands",
      title: c.command,
      subtitle: c.shortDescription,
      href: `/cli?cmd=${c.id}`,
      badge: c.group,
    }));

    return [...STATIC_PAGES, ...taskItems, ...cliItems];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.badge && item.badge.toLowerCase().includes(q))
    );
  }, [allItems, query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev + 1) % filtered.length : 0
        );
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        );
        return;
      }
      if (e.key === "Enter" && filtered[activeIndex]) {
        e.preventDefault();
        const target = filtered[activeIndex];
        onClose();
        router.push(target.href);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, filtered, activeIndex, onClose, router]);

  if (!open) return null;

  const grouped = (["Pages", "Validated Tasks", "CLI Commands"] as const)
    .map((group) => ({
      group,
      items: filtered.filter((item) => item.group === group),
    }))
    .filter((section) => section.items.length > 0);

  let runningIndex = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-foreground/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation and search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-border-strong bg-card shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 h-13 border-b border-border">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a task, CLI command, or page..."
            aria-label="Search tasks, CLI commands, and pages"
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-subtle-foreground focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex items-center justify-center w-7 h-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto py-2">
          {grouped.length === 0 ? (
            <div className="px-6 py-10 text-center space-y-2">
              <p className="text-sm font-medium text-foreground">
                No matches for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-muted-foreground">
                Try searching for a task ID like <code className="font-mono">zod-array-unique</code> or a command like <code className="font-mono">quinox check</code>.
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-2 inline-flex items-center px-3 py-1.5 rounded-md border border-border text-xs font-medium hover:bg-secondary cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            grouped.map((section) => (
              <div key={section.group} className="px-2 py-1.5">
                <div className="px-2.5 pb-1 text-[11px] font-mono uppercase tracking-wider text-subtle-foreground">
                  {section.group}
                </div>
                <div className="space-y-0.5">
                  {section.items.map((item) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => {
                          onClose();
                          router.push(item.href);
                        }}
                        className={cn(
                          "w-full text-left px-2.5 py-2 rounded-md flex items-center justify-between gap-3 transition-colors cursor-pointer",
                          active
                            ? "bg-secondary text-foreground"
                            : "text-foreground/85 hover:bg-secondary/60"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.group === "Pages" ? (
                            <Compass
                              className="w-4 h-4 text-muted-foreground shrink-0"
                              aria-hidden="true"
                            />
                          ) : item.group === "Validated Tasks" ? (
                            <FileCode2
                              className="w-4 h-4 text-verified shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <Terminal
                              className="w-4 h-4 text-muted-foreground shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0">
                            <div
                              className={cn(
                                "text-sm font-medium truncate",
                                item.group !== "Pages" && "font-mono text-[13px]"
                              )}
                            >
                              {item.title}
                            </div>
                            <div className="text-xs text-muted-foreground truncate">
                              {item.subtitle}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {item.badge ? (
                            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-sm bg-card border border-border text-muted-foreground tabular-nums">
                              {item.badge}
                            </span>
                          ) : null}
                          <ArrowRight
                            className={cn(
                              "w-3.5 h-3.5 transition-opacity",
                              active ? "opacity-100" : "opacity-0"
                            )}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-border bg-secondary/50 flex items-center justify-between text-[11px] font-mono text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>Esc Close</span>
          </div>
          <span className="inline-flex items-center gap-1 text-verified">
            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
            Harbor 0.25.0
          </span>
        </div>
      </div>
    </div>
  );
}
