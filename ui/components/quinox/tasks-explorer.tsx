"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpDown,
  FileCode2,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import {
  PROJECT_META,
  TASKS,
  getAggregateStats,
  type MutationStrength,
  type TaskDifficulty,
  type TaskOrigin,
  type ZodSurfaceKey,
} from "@/lib/quinox-data";
import {
  DifficultyBadge,
  MutationBadge,
  OriginBadge,
  VerifiedReadyBadge,
} from "./status-badges";
import { cn } from "@/lib/utils";

type SortKey =
  | "default"
  | "mutation-asc"
  | "regression-desc"
  | "feature-desc"
  | "oracle-fast";

export function TasksExplorer() {
  const stats = getAggregateStats();
  const [query, setQuery] = useState("");
  const [origin, setOrigin] = useState<"all" | TaskOrigin>("all");
  const [surface, setSurface] = useState<"all" | ZodSurfaceKey>("all");
  const [difficulty, setDifficulty] = useState<"all" | TaskDifficulty>("all");
  const [strength, setStrength] = useState<"all" | MutationStrength>("all");
  const [sortBy, setSortBy] = useState<SortKey>("default");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matches = TASKS.filter((task) => {
      if (origin !== "all" && task.type !== origin) return false;
      if (surface !== "all" && !task.surfaces.includes(surface)) return false;
      if (difficulty !== "all" && task.difficulty !== difficulty) return false;
      if (strength !== "all" && task.mutationStrength !== strength) return false;
      if (!q) return true;

      return (
        task.id.toLowerCase().includes(q) ||
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        task.subsystem.toLowerCase().includes(q) ||
        task.mutationNote.toLowerCase().includes(q) ||
        task.changedFiles.some((f) => f.toLowerCase().includes(q))
      );
    });

    const sorted = [...matches];
    if (sortBy === "mutation-asc") {
      sorted.sort((a, b) => a.mutationReward - b.mutationReward);
    } else if (sortBy === "regression-desc") {
      sorted.sort((a, b) => b.regressionTotal - a.regressionTotal);
    } else if (sortBy === "feature-desc") {
      sorted.sort((a, b) => b.featureTotal - a.featureTotal);
    } else if (sortBy === "oracle-fast") {
      sorted.sort((a, b) => a.durations.oracleSec - b.durations.oracleSec);
    }

    return sorted;
  }, [query, origin, surface, difficulty, strength, sortBy]);

  const activeChips: { label: string; onClear: () => void }[] = [];
  if (query.trim()) {
    activeChips.push({
      label: `Search: "${query.trim()}"`,
      onClear: () => setQuery(""),
    });
  }
  if (origin !== "all") {
    activeChips.push({
      label: `Origin: ${origin}`,
      onClear: () => setOrigin("all"),
    });
  }
  if (surface !== "all") {
    activeChips.push({
      label: `Surface: ${surface}`,
      onClear: () => setSurface("all"),
    });
  }
  if (difficulty !== "all") {
    activeChips.push({
      label: `Difficulty: ${difficulty}`,
      onClear: () => setDifficulty("all"),
    });
  }
  if (strength !== "all") {
    activeChips.push({
      label: `Mutation: ${strength}`,
      onClear: () => setStrength("all"),
    });
  }

  const resetAll = () => {
    setQuery("");
    setOrigin("all");
    setSurface("all");
    setDifficulty("all");
    setStrength("all");
    setSortBy("default");
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 lg:py-14 space-y-8">
      {/* Page Monograph Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-border">
        <div className="space-y-3 max-w-2xl">
          <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
            Harbor {PROJECT_META.harborVersion} Catalog · {PROJECT_META.targetRepoShort}@{PROJECT_META.targetVersion}
          </div>
          <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.035em]">
            Validated Coding Task{" "}
            <span className="font-editorial italic font-normal">Explorer</span>
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Search, filter, and inspect every generated feature-development
            benchmark package. Click any task to open its full requirements,
            changed files, Harbor container timings, and blind publish payload.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:gap-6 rounded-lg border border-border bg-card px-5 py-3.5 shrink-0">
          <div>
            <div className="font-mono text-lg font-semibold tabular-nums">
              {stats.totalTasks}
            </div>
            <div className="text-[11px] font-mono text-muted-foreground">
              Total Ready
            </div>
          </div>
          <div className="border-l border-border pl-4 sm:pl-6">
            <div className="font-mono text-lg font-semibold tabular-nums">
              {stats.totalRegression.toLocaleString()}
            </div>
            <div className="text-[11px] font-mono text-muted-foreground">
              Regressions
            </div>
          </div>
          <div className="border-l border-border pl-4 sm:pl-6">
            <div className="font-mono text-lg font-semibold tabular-nums text-verified">
              {stats.totalFeature}
            </div>
            <div className="text-[11px] font-mono text-muted-foreground">
              Feature Tests
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Facet Search, Filter & View Controls */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-4">
        <div className="grid gap-3 md:grid-cols-12 items-center">
          <div className="relative md:col-span-5">
            <Search
              className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, API, file path, or mutation note..."
              aria-label="Search task packages"
              className="w-full h-10 pl-9 pr-3 rounded-md border border-input bg-background text-sm text-foreground placeholder:text-subtle-foreground"
            />
          </div>

          <div className="md:col-span-7 flex flex-wrap items-center gap-2 md:justify-end">
            <label className="sr-only" htmlFor="filter-origin">
              Filter by origin
            </label>
            <select
              id="filter-origin"
              value={origin}
              onChange={(e) => setOrigin(e.target.value as "all" | TaskOrigin)}
              className="h-10 px-3 rounded-md border border-input bg-background text-xs font-mono text-foreground cursor-pointer"
            >
              <option value="all">Origin: All</option>
              <option value="curated">Origin: Curated (5)</option>
              <option value="dynamic">Origin: Dynamic (3)</option>
            </select>

            <label className="sr-only" htmlFor="filter-surface">
              Filter by Zod surface
            </label>
            <select
              id="filter-surface"
              value={surface}
              onChange={(e) => setSurface(e.target.value as "all" | ZodSurfaceKey)}
              className="h-10 px-3 rounded-md border border-input bg-background text-xs font-mono text-foreground cursor-pointer"
            >
              <option value="all">Surface: Any</option>
              <option value="core">Surface: v4 core</option>
              <option value="classic">Surface: classic</option>
              <option value="mini">Surface: mini</option>
            </select>

            <label className="sr-only" htmlFor="filter-difficulty">
              Filter by difficulty
            </label>
            <select
              id="filter-difficulty"
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as "all" | TaskDifficulty)
              }
              className="h-10 px-3 rounded-md border border-input bg-background text-xs font-mono text-foreground cursor-pointer"
            >
              <option value="all">Difficulty: Any</option>
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>

            <label className="sr-only" htmlFor="filter-strength">
              Filter by mutation strength
            </label>
            <select
              id="filter-strength"
              value={strength}
              onChange={(e) =>
                setStrength(e.target.value as "all" | MutationStrength)
              }
              className="h-10 px-3 rounded-md border border-input bg-background text-xs font-mono text-foreground cursor-pointer"
            >
              <option value="all">Mutation: All</option>
              <option value="strong">Strong (≤ 0.40)</option>
              <option value="moderate">Moderate (0.41–0.70)</option>
              <option value="upper">Edge (&gt; 0.70)</option>
            </select>
          </div>
        </div>

        {/* Summary, Sort, and View Switcher Bar */}
        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {filtered.length} of {TASKS.length} tasks
            </span>

            {activeChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.onClear}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-secondary border border-border text-[11px] font-mono text-foreground hover:border-border-strong cursor-pointer"
              >
                <span>{chip.label}</span>
                <X className="w-3 h-3 text-muted-foreground" aria-hidden="true" />
              </button>
            ))}

            {activeChips.length > 0 || sortBy !== "default" ? (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-foreground cursor-pointer ml-1"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset all</span>
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5">
              <ArrowUpDown
                className="w-3.5 h-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <label className="sr-only" htmlFor="sort-tasks">
                Sort tasks
              </label>
              <select
                id="sort-tasks"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className="h-8 px-2.5 rounded-md border border-input bg-background text-xs font-mono text-foreground cursor-pointer"
              >
                <option value="default">Sort: Suite order</option>
                <option value="mutation-asc">Sort: Strongest mutation catch</option>
                <option value="regression-desc">Sort: Most regression tests</option>
                <option value="feature-desc">Sort: Most feature tests</option>
                <option value="oracle-fast">Sort: Fastest oracle run</option>
              </select>
            </div>

            <div
              role="group"
              aria-label="Layout view"
              className="inline-flex rounded-md border border-border bg-secondary/60 p-0.5"
            >
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                aria-pressed={viewMode === "cards"}
                aria-label="Card view"
                className={cn(
                  "p-1.5 rounded-sm cursor-pointer transition-colors",
                  viewMode === "cards"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
                aria-label="Table view"
                className={cn(
                  "p-1.5 rounded-sm cursor-pointer transition-colors",
                  viewMode === "table"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <List className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Area */}
      {filtered.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-14 text-center space-y-3">
          <p className="text-base font-semibold text-foreground">
            No task packages match these filters.
          </p>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Refine your search terms or clear one of the active filter chips to
            restore results from the 8 validated Zod benchmarks.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="control-press mt-2 inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-foreground text-background text-xs font-medium cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset all filters</span>
          </button>
        </div>
      ) : viewMode === "cards" ? (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((task) => (
            <Link
              key={task.id}
              href={`/tasks/${task.id}`}
              className="surface-interactive group rounded-lg border border-border bg-card p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground group-hover:underline">
                      {task.id}
                    </span>
                    <VerifiedReadyBadge />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <OriginBadge type={task.type} family={task.family} />
                    <DifficultyBadge difficulty={task.difficulty} />
                  </div>
                </div>

                <div>
                  <h2 className="text-lg font-semibold tracking-[-0.02em] text-foreground">
                    {task.title}
                  </h2>
                  <p className="text-xs font-mono text-subtle-foreground mt-0.5">
                    {task.subsystem} · {task.surface}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed mt-2">
                    {task.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {task.changedFiles.slice(0, 3).map((file) => (
                    <span
                      key={file}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-secondary border border-border font-mono text-[11px] text-muted-foreground"
                    >
                      <FileCode2 className="w-3 h-3" aria-hidden="true" />
                      {file.replace("packages/zod/src/", "")}
                    </span>
                  ))}
                  {task.changedFiles.length > 3 ? (
                    <span className="px-2 py-0.5 rounded-sm bg-secondary font-mono text-[11px] text-muted-foreground">
                      +{task.changedFiles.length - 3} more
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="pt-4 border-t border-border space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
                    <span className="px-1.5 py-0.5 rounded-sm bg-secondary text-muted-foreground">
                      NOP {task.nopReward.toFixed(1)}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-sm bg-verified-bg text-verified font-medium">
                      Oracle {task.oracleReward.toFixed(1)}
                    </span>
                    <MutationBadge
                      reward={task.mutationReward}
                      strength={task.mutationStrength}
                    />
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-foreground">
                    <span>Specification</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-subtle-foreground tabular-nums">
                  <span>
                    {task.regressionPassed}/{task.regressionTotal} reg ·{" "}
                    {task.featurePassed}/{task.featureTotal} feat
                  </span>
                  <span>
                    oracle {task.durations.oracle} · lint 0
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-secondary/45 font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
                  <th className="py-3.5 px-5">Task ID</th>
                  <th className="py-3.5 px-4">Origin &amp; Surface</th>
                  <th className="py-3.5 px-4">Difficulty</th>
                  <th className="py-3.5 px-4 text-right">NOP / Oracle</th>
                  <th className="py-3.5 px-4 text-right">Mutation</th>
                  <th className="py-3.5 px-4 text-right">Tests (Reg/Feat)</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {filtered.map((task) => (
                  <tr
                    key={task.id}
                    className="hover:bg-secondary/40 transition-colors"
                  >
                    <td className="py-4 px-5">
                      <Link
                        href={`/tasks/${task.id}`}
                        className="font-mono text-xs font-semibold text-foreground hover:underline block"
                      >
                        {task.id}
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        {task.title}
                      </span>
                    </td>
                    <td className="py-4 px-4 space-y-1">
                      <OriginBadge type={task.type} family={task.family} />
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {task.surface}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <DifficultyBadge difficulty={task.difficulty} />
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-xs tabular-nums">
                      <span className="text-muted-foreground">
                        {task.nopReward.toFixed(1)}
                      </span>{" "}
                      →{" "}
                      <span className="text-verified font-semibold">
                        {task.oracleReward.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <MutationBadge
                        reward={task.mutationReward}
                        strength={task.mutationStrength}
                      />
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-xs text-muted-foreground tabular-nums">
                      {task.regressionPassed} / {task.featurePassed}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <Link
                        href={`/tasks/${task.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:underline"
                      >
                        <span>Inspect</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
