"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw, Search } from "lucide-react";
import {
  TASKS,
  type TaskOrigin,
  type ZodSurfaceKey,
} from "@/lib/quinox-data";
import {
  DifficultyBadge,
  MutationBadge,
  OriginBadge,
} from "./status-badges";
import { Reveal } from "./reveal";
import { cn } from "@/lib/utils";

export function HomeTasksPreview() {
  const [query, setQuery] = useState("");
  const [origin, setOrigin] = useState<"all" | TaskOrigin>("all");
  const [surface, setSurface] = useState<"all" | ZodSurfaceKey>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TASKS.filter((task) => {
      if (origin !== "all" && task.type !== origin) return false;
      if (surface !== "all" && !task.surfaces.includes(surface)) return false;
      if (!q) return true;
      return (
        task.id.toLowerCase().includes(q) ||
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        task.subsystem.toLowerCase().includes(q)
      );
    });
  }, [query, origin, surface]);

  const hasFilters = query.trim() !== "" || origin !== "all" || surface !== "all";

  const resetFilters = () => {
    setQuery("");
    setOrigin("all");
    setSurface("all");
  };

  return (
    <section id="tasks" className="py-18 lg:py-24 border-b border-border">
      <Reveal className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl space-y-3">
            <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
              Verified Task Suite · Zod v4.6.7
            </div>
            <h2 className="text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.03em]">
              Eight distinct feature benchmarks, ready for Harbor.
            </h2>
            <p className="text-base text-muted-foreground leading-relaxed">
              Spanning collection checks, metadata registries, recursive error
              traversal, schema transformations, and live-discovered mini parity.
            </p>
          </div>

          <Link
            href="/tasks"
            className="control-press inline-flex items-center gap-2 h-10 px-4 rounded-md border border-border-strong bg-card text-sm font-medium text-foreground hover:bg-secondary w-fit"
          >
            <span>Open Full Explorer</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Airbnb-Inspired Intuitive Search & Filter Bar */}
        <div className="rounded-lg border border-border bg-card p-3 sm:p-4 mb-6 space-y-3">
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by task ID, Zod API, or subsystem..."
                aria-label="Search validated tasks"
                className="w-full h-9 pl-9 pr-3 rounded-md border border-input bg-background text-sm text-foreground placeholder:text-subtle-foreground"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Filter by origin"
                className="inline-flex rounded-md border border-border bg-secondary/60 p-0.5"
              >
                {(
                  [
                    { id: "all", label: "All (8)" },
                    { id: "curated", label: "Curated (5)" },
                    { id: "dynamic", label: "Dynamic (3)" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={origin === item.id}
                    onClick={() => setOrigin(item.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-sm text-xs font-mono cursor-pointer transition-colors",
                      origin === item.id
                        ? "bg-card text-foreground font-medium shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div
                role="group"
                aria-label="Filter by Zod surface"
                className="inline-flex rounded-md border border-border bg-secondary/60 p-0.5"
              >
                {(
                  [
                    { id: "all", label: "Any surface" },
                    { id: "core", label: "core" },
                    { id: "classic", label: "classic" },
                    { id: "mini", label: "mini" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={surface === item.id}
                    onClick={() => setSurface(item.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-sm text-xs font-mono cursor-pointer transition-colors",
                      surface === item.id
                        ? "bg-card text-foreground font-medium shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border">
            <span className="font-mono tabular-nums">
              Showing {filtered.length} of {TASKS.length} validated task packages
            </span>
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-mono text-foreground hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset filters</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Results Grid or Actionable Empty State */}
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-12 text-center space-y-3">
            <p className="text-base font-medium text-foreground">
              No tasks match the active filters.
            </p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Try clearing your search query or switching to &ldquo;Any
              surface&rdquo; to browse all 8 validated Zod task packages.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="control-press mt-2 inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-foreground text-background text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset all filters</span>
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map((task) => (
              <Link
                key={task.id}
                href={`/tasks/${task.id}`}
                className="surface-interactive group rounded-lg border border-border bg-card p-5 sm:p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground group-hover:underline">
                      {task.id}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <OriginBadge type={task.type} family={task.family} />
                      <DifficultyBadge difficulty={task.difficulty} />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold tracking-[-0.015em] text-foreground">
                      {task.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mt-1.5 line-clamp-2">
                      {task.description}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-border space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-muted-foreground">{task.surface}</span>
                    <span className="text-foreground tabular-nums">
                      {task.regressionPassed} reg · {task.featurePassed} feat
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                      <span className="px-1.5 py-0.5 rounded-sm bg-secondary text-muted-foreground">
                        NOP 0.0
                      </span>
                      <span className="px-1.5 py-0.5 rounded-sm bg-verified-bg text-verified font-medium">
                        Oracle 1.0
                      </span>
                      <MutationBadge
                        reward={task.mutationReward}
                        strength={task.mutationStrength}
                      />
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
                      <span>Inspect</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Reveal>
    </section>
  );
}
