import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";
import { TASKS, getAggregateStats } from "@/lib/quinox-data";
import { Reveal } from "./reveal";
import { cn } from "@/lib/utils";

export function HomeValidationSnapshot() {
  const stats = getAggregateStats();

  return (
    <section
      id="validation"
      className="py-18 lg:py-24 border-b border-border bg-secondary/35"
    >
      <Reveal className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-3">
            <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
              Harbor 0.25.0 Verification Proof
            </div>
            <h2 className="text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.03em]">
              Three container runs prove every benchmark is honest.
            </h2>
            <p className="text-base text-muted-foreground leading-relaxed">
              Passing an oracle patch is not enough. Quinox executes baseline,
              oracle, and compiled semantic mutation controls inside Docker so
              trivial or broken tests are caught automatically.
            </p>
          </div>

          <Link
            href="/validation"
            className="control-press inline-flex items-center gap-2 h-10 px-4 rounded-md border border-border-strong bg-card text-sm font-medium text-foreground hover:bg-secondary w-fit"
          >
            <span>Open Validation Dashboard</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {/* 3-Gate Proof Cards */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <div className="rounded-lg border border-border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                01 · Baseline (nop)
              </span>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-sm bg-secondary border border-border tabular-nums">
                reward = 0.0
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Runs against untouched <code className="font-mono text-xs text-foreground">v4.6.7</code>.
              All existing regression tests pass first, then staged feature tests
              fail cleanly.
            </p>
          </div>

          <div className="rounded-lg border border-verified-border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-verified">
                02 · Reference (oracle)
              </span>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-sm bg-verified-bg border border-verified-border text-verified tabular-nums">
                reward = 1.0
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Applies <code className="font-mono text-xs text-foreground">reference.patch</code>,
              builds CJS+ESM declarations via <code className="font-mono text-xs text-foreground">nub run build</code>,
              and passes 100% of regression, compile-mode, and feature tests.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                03 · Semantic Mutation
              </span>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-sm bg-caution-bg border border-caution-border text-caution tabular-nums">
                reward &lt; 1.0
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Injects a subtle defect that compiles cleanly under strict{" "}
              <code className="font-mono text-xs text-foreground">tsc</code> and keeps
              regressions green — proving feature tests detect real logic bugs.
            </p>
          </div>
        </div>

        {/* Clean Visual Mutation Sensitivity Summary */}
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Semantic Mutation Sensitivity Across All 8 Tasks
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Lower mutation reward indicates stronger behavioral defect detection (mean: {stats.avgMutation}).
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs text-verified">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              8/8 passed all 3 gates
            </span>
          </div>

          <div className="divide-y divide-border">
            {TASKS.map((task) => {
              const barColor =
                task.mutationStrength === "strong"
                  ? "bg-verified"
                  : task.mutationStrength === "moderate"
                    ? "bg-caution"
                    : "bg-destructive";
              return (
                <Link
                  key={task.id}
                  href={`/tasks/${task.id}`}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-secondary/50 transition-colors"
                >
                  <div className="sm:w-64 shrink-0 flex items-center gap-2">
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
                    <span className="font-mono text-xs font-medium text-foreground truncate">
                      {task.id}
                    </span>
                  </div>

                  <div className="flex-1 flex items-center gap-3">
                    <div
                      className="flex-1 h-2 rounded-full bg-secondary overflow-hidden"
                      aria-hidden="true"
                    >
                      <div
                        className={cn("h-full rounded-full", barColor)}
                        style={{ width: `${Math.round(task.mutationReward * 100)}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs tabular-nums text-foreground w-14 text-right">
                      {task.mutationReward.toFixed(4)}
                    </span>
                  </div>

                  <div className="sm:w-44 shrink-0 flex items-center justify-between sm:justify-end gap-3 font-mono text-[11px] text-muted-foreground tabular-nums">
                    <span>
                      mut: {task.mutationFeaturePassed}/{task.featureTotal} feat
                    </span>
                    <span>oracle: {task.durations.oracle}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
