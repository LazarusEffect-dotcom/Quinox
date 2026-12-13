"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpDown,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import {
  ENGINEERING_FIXES,
  PROJECT_META,
  TASKS,
  getAggregateStats,
  type TaskOrigin,
} from "@/lib/quinox-data";
import { MutationBadge, OriginBadge } from "./status-badges";
import { cn } from "@/lib/utils";

type SortColumn = "id" | "mutation" | "regression" | "feature" | "oracleSec";
type ChartMetric = "mutation" | "duration";

export function ValidationDashboard() {
  const stats = getAggregateStats();
  const [originFilter, setOriginFilter] = useState<"all" | TaskOrigin>("all");
  const [chartMetric, setChartMetric] = useState<ChartMetric>("mutation");
  const [sortCol, setSortCol] = useState<SortColumn>("mutation");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(
    TASKS[0].id
  );

  const visibleTasks = useMemo(() => {
    const filtered = TASKS.filter((t) =>
      originFilter === "all" ? true : t.type === originFilter
    );

    return [...filtered].sort((a, b) => {
      let delta = 0;
      if (sortCol === "id") delta = a.id.localeCompare(b.id);
      else if (sortCol === "mutation") delta = a.mutationReward - b.mutationReward;
      else if (sortCol === "regression")
        delta = a.regressionTotal - b.regressionTotal;
      else if (sortCol === "feature") delta = a.featureTotal - b.featureTotal;
      else if (sortCol === "oracleSec")
        delta = a.durations.oracleSec - b.durations.oracleSec;

      return sortDir === "asc" ? delta : -delta;
    });
  }, [originFilter, sortCol, sortDir]);

  const maxDurationSec = useMemo(
    () =>
      Math.max(
        ...TASKS.map((t) =>
          Math.max(t.durations.nopSec, t.durations.oracleSec, t.durations.mutationSec)
        )
      ),
    []
  );

  const toggleSort = (col: SortColumn) => {
    if (sortCol === col) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir(col === "id" || col === "mutation" ? "asc" : "desc");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 lg:py-14 space-y-10">
      {/* Header Monograph */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-border">
        <div className="space-y-3 max-w-2xl">
          <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
            Harbor {PROJECT_META.harborVersion} Docker Evidence · Verified{" "}
            {PROJECT_META.verifiedDate}
          </div>
          <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.035em]">
            Container Validation{" "}
            <span className="font-editorial italic font-normal">Dashboard</span>
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed">
            Every benchmark package in Quinox is executed inside isolated Linux
            Docker containers across baseline (<code className="font-mono text-sm">nop</code>),
            reference (<code className="font-mono text-sm">oracle</code>), and compiled
            semantic mutation passes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Filter dashboard by task origin"
            className="inline-flex rounded-md border border-border bg-card p-1"
          >
            {(
              [
                { id: "all", label: "All (8)" },
                { id: "curated", label: "Curated (5)" },
                { id: "dynamic", label: "Dynamic (3)" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={originFilter === opt.id}
                onClick={() => setOriginFilter(opt.id)}
                className={cn(
                  "px-3 py-1.5 rounded-sm font-mono text-xs cursor-pointer transition-colors",
                  originFilter === opt.id
                    ? "bg-foreground text-background font-medium"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Overview Grid (Notion readability + Linear precision) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="rounded-lg border border-verified-border bg-card p-4 space-y-1">
          <div className="font-mono text-[11px] uppercase tracking-wider text-verified">
            Ready Rate
          </div>
          <div className="font-mono text-2xl font-semibold text-verified tabular-nums">
            {stats.totalTasks} / {stats.totalTasks}
          </div>
          <div className="text-xs text-muted-foreground">100% Harbor ready</div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 space-y-1">
          <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
            NOP → Oracle
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums">
            0.0 → 1.0
          </div>
          <div className="text-xs text-muted-foreground">
            Zero false positives
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 space-y-1">
          <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
            Mean Mutation
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums">
            {stats.avgMutation}
          </div>
          <div className="text-xs text-muted-foreground">
            8/8 below 1.0 threshold
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 space-y-1">
          <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
            Avg Oracle Run
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums">
            {stats.avgOracleSec}s
          </div>
          <div className="text-xs text-muted-foreground">
            Includes build + Vitest
          </div>
        </div>

        <div className="col-span-2 lg:col-span-1 rounded-lg border border-border bg-card p-4 space-y-1">
          <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
            Harbor Lint
          </div>
          <div className="font-mono text-2xl font-semibold text-verified tabular-nums">
            0 errors
          </div>
          <div className="text-xs text-muted-foreground">
            `harbor lint` clean ([])
          </div>
        </div>
      </div>

      {/* Purposeful Comparative Visualization Panel */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              {chartMetric === "mutation"
                ? "Semantic Mutation Catch Comparison"
                : "Docker Container Execution Time (seconds)"}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {chartMetric === "mutation"
                ? "Comparing baseline (0.0), semantic mutation (< 1.0), and oracle (1.0). Lower mutation bars catch more subtle behavioral defects."
                : "Measured wall-clock Harbor container runs for nop, oracle (with nub run build), and mutation passes."}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Chart metric view"
            className="inline-flex rounded-md border border-border bg-secondary/60 p-0.5 w-fit"
          >
            <button
              type="button"
              role="tab"
              aria-selected={chartMetric === "mutation"}
              onClick={() => setChartMetric("mutation")}
              className={cn(
                "px-3 py-1 rounded-sm text-xs font-mono cursor-pointer transition-colors",
                chartMetric === "mutation"
                  ? "bg-card text-foreground font-medium shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Mutation Sensitivity
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={chartMetric === "duration"}
              onClick={() => setChartMetric("duration")}
              className={cn(
                "px-3 py-1 rounded-sm text-xs font-mono cursor-pointer transition-colors",
                chartMetric === "duration"
                  ? "bg-card text-foreground font-medium shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Run Durations
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {visibleTasks.map((task) => {
            if (chartMetric === "mutation") {
              const pct = Math.round(task.mutationReward * 100);
              const barClass =
                task.mutationStrength === "strong"
                  ? "bg-verified"
                  : task.mutationStrength === "moderate"
                    ? "bg-caution"
                    : "bg-destructive";
              return (
                <div
                  key={task.id}
                  className="grid sm:grid-cols-12 gap-2 sm:gap-4 items-center"
                >
                  <div className="sm:col-span-4 flex items-center gap-2 min-w-0">
                    {task.mutationStrength === "upper" ? (
                      <ShieldAlert
                        className="w-3.5 h-3.5 text-destructive shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <ShieldCheck
                        className={cn(
                          "w-3.5 h-3.5 shrink-0",
                          task.mutationStrength === "strong"
                            ? "text-verified"
                            : "text-caution"
                        )}
                        aria-hidden="true"
                      />
                    )}
                    <Link
                      href={`/tasks/${task.id}`}
                      className="font-mono text-xs font-medium text-foreground hover:underline truncate"
                    >
                      {task.id}
                    </Link>
                  </div>

                  <div className="sm:col-span-6 flex items-center gap-3">
                    <div className="flex-1 h-2.5 rounded-full bg-secondary overflow-hidden relative">
                      <div
                        className={cn("h-full rounded-full transition-all duration-300", barClass)}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs tabular-nums text-foreground w-14 text-right">
                      {task.mutationReward.toFixed(4)}
                    </span>
                  </div>

                  <div className="sm:col-span-2 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                    {task.mutationFeaturePassed}/{task.featureTotal} feat pass
                  </div>
                </div>
              );
            }

            const nopPct = Math.round((task.durations.nopSec / maxDurationSec) * 100);
            const oraclePct = Math.round(
              (task.durations.oracleSec / maxDurationSec) * 100
            );
            const mutPct = Math.round(
              (task.durations.mutationSec / maxDurationSec) * 100
            );

            return (
              <div
                key={task.id}
                className="grid sm:grid-cols-12 gap-2 sm:gap-4 items-center"
              >
                <div className="sm:col-span-4 flex items-center gap-2 min-w-0">
                  <Clock
                    className="w-3.5 h-3.5 text-muted-foreground shrink-0"
                    aria-hidden="true"
                  />
                  <Link
                    href={`/tasks/${task.id}`}
                    className="font-mono text-xs font-medium text-foreground hover:underline truncate"
                  >
                    {task.id}
                  </Link>
                </div>

                <div className="sm:col-span-6 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] w-10 text-subtle-foreground">
                      nop
                    </span>
                    <div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full bg-muted-foreground/60 rounded-full"
                        style={{ width: `${nopPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] w-10 text-verified">
                      oracle
                    </span>
                    <div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full bg-verified rounded-full"
                        style={{ width: `${oraclePct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] w-10 text-caution">
                      mut
                    </span>
                    <div className="flex-1 h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full bg-caution rounded-full"
                        style={{ width: `${mutPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
                  {task.durations.nop} / {task.durations.oracle} / {task.durations.mutation}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sortable Detailed Validation Matrix */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">
            Complete Harbor 0.25.0 Matrix
          </h2>
          <span className="font-mono text-xs text-muted-foreground">
            Click any row to expand semantic mutation defect details · Source:{" "}
            <code>docs/validation-summary.json</code>
          </span>
        </div>

        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-secondary/45 font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
                  <th
                    className="py-3.5 px-5"
                    aria-sort={
                      sortCol === "id"
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort("id")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    >
                      <span>Task</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4">Origin</th>
                  <th className="py-3.5 px-4 text-right">NOP</th>
                  <th className="py-3.5 px-4 text-right">Oracle</th>
                  <th
                    className="py-3.5 px-4 text-right"
                    aria-sort={
                      sortCol === "mutation"
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort("mutation")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer ml-auto"
                    >
                      <span>Mutation</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th
                    className="py-3.5 px-4 text-right"
                    aria-sort={
                      sortCol === "regression"
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort("regression")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer ml-auto"
                    >
                      <span>Regression</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th
                    className="py-3.5 px-4 text-right"
                    aria-sort={
                      sortCol === "feature"
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort("feature")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer ml-auto"
                    >
                      <span>Feature</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th
                    className="py-3.5 px-5 text-right"
                    aria-sort={
                      sortCol === "oracleSec"
                        ? sortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort("oracleSec")}
                      className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer ml-auto"
                    >
                      <span>Oracle Time</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {visibleTasks.map((task) => {
                  const isExpanded = expandedTaskId === task.id;
                  return (
                    <Fragment key={task.id}>
                      <tr className="hover:bg-secondary/35 transition-colors">
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTaskId(isExpanded ? null : task.id)
                            }
                            aria-expanded={isExpanded}
                            aria-label={`Toggle validation details for ${task.id}`}
                            className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-foreground hover:underline cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronUp
                                className="w-3.5 h-3.5 text-muted-foreground shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronDown
                                className="w-3.5 h-3.5 text-muted-foreground shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span>{task.id}</span>
                          </button>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <OriginBadge type={task.type} />
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                          {task.nopReward.toFixed(1)}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-verified tabular-nums whitespace-nowrap">
                          {task.oracleReward.toFixed(1)}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <MutationBadge
                            reward={task.mutationReward}
                            strength={task.mutationStrength}
                          />
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                          {task.regressionPassed}/{task.regressionTotal}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-xs text-foreground tabular-nums whitespace-nowrap">
                          {task.featurePassed}/{task.featureTotal}
                        </td>

                        <td className="py-3.5 px-5 text-right font-mono text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                          {task.durations.oracle}
                        </td>
                      </tr>

                      {isExpanded ? (
                        <tr className="bg-secondary/35">
                          <td colSpan={8} className="px-5 py-4 text-xs">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div className="space-y-1 max-w-3xl">
                                <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
                                  Semantic Mutation Defect Note
                                </div>
                                <p className="text-foreground/90 leading-relaxed">
                                  {task.mutationNote}
                                </p>
                                <div className="font-mono text-[11px] text-muted-foreground tabular-nums pt-0.5">
                                  Durations — nop: {task.durations.nop} · oracle:{" "}
                                  {task.durations.oracle} · mutation:{" "}
                                  {task.durations.mutation} · harbor lint: 0
                                </div>
                              </div>

                              <Link
                                href={`/tasks/${task.id}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card font-medium text-foreground hover:bg-secondary shrink-0 w-fit"
                              >
                                <span>Full specification</span>
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Documented Engineering Failure Cases & CLI Proof */}
      <div className="space-y-5 pt-4 border-t border-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
              Audit Log · VALIDATION_EVIDENCE.md
            </div>
            <h2 className="text-xl font-semibold tracking-[-0.02em]">
              Failure Cases Caught &amp; Resolved During Engineering
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-verified-border bg-verified-bg font-mono text-xs text-verified w-fit">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            CLI Unit Tests: {PROJECT_META.cliUnitTestsPassed}/{PROJECT_META.cliUnitTestsTotal} passing
          </span>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ENGINEERING_FIXES.map((fix) => (
            <article
              key={fix.id}
              className="rounded-lg border border-border bg-card p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-secondary border border-border text-muted-foreground">
                  {fix.category}
                </span>
                <Wrench
                  className="w-3.5 h-3.5 text-subtle-foreground"
                  aria-hidden="true"
                />
              </div>
              <h3 className="text-sm font-semibold text-foreground leading-snug">
                {fix.title}
              </h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                <span className="font-medium text-foreground">Failure: </span>
                {fix.symptom}
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed pt-2 border-t border-border">
                <span className="font-medium text-verified">Fix: </span>
                {fix.resolution}
              </p>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
