"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  GitCommit,
  Play,
  RotateCcw,
  Terminal,
} from "lucide-react";
import {
  PIPELINE_STAGES,
  PROJECT_META,
  getAggregateStats,
} from "@/lib/quinox-data";
import { CopyButton } from "./copy-button";
import { AnimatedSphere } from "./animated-sphere";
import { cn } from "@/lib/utils";

const HERO_COMMAND =
  "quinox run --repo ../zod-repo --mode curated --out runs/verify --check --mutate";

export function HomeHero() {
  const stats = getAggregateStats();
  const [activeStageIdx, setActiveStageIdx] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  const stage = PIPELINE_STAGES[activeStageIdx] ?? PIPELINE_STAGES[0];

  useEffect(() => {
    if (!isAutoPlaying) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setIsAutoPlaying(false);
      return;
    }

    const timer = window.setInterval(() => {
      setActiveStageIdx((prev) => {
        if (prev >= PIPELINE_STAGES.length - 1) {
          setIsAutoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1900);

    return () => window.clearInterval(timer);
  }, [isAutoPlaying]);

  const handleReplay = () => {
    setActiveStageIdx(0);
    setIsAutoPlaying(true);
  };

  return (
    <section className="relative border-b border-border overflow-hidden">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pt-10 pb-14 lg:pt-16 lg:pb-20">
        {/* Top Hero Band: Editorial Pitch + Unobstructed AnimatedSphere */}
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Pitch (Stripe clarity + Pentagram typography) */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-7">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-border bg-card text-foreground font-medium">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-verified"
                  aria-hidden="true"
                />
                Harbor {PROJECT_META.harborVersion}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-border bg-secondary/70">
                <GitCommit className="w-3.5 h-3.5" aria-hidden="true" />
                {PROJECT_META.targetRepoShort}@{PROJECT_META.targetVersion} ({PROJECT_META.baseCommitShort})
              </span>
            </div>

            <div className="space-y-4">
              <h1 className="text-[clamp(2.35rem,5vw,4.15rem)] font-semibold leading-[1.04] tracking-[-0.038em] text-foreground">
                Turn pinned repositories into{" "}
                <span className="font-editorial italic font-normal tracking-[-0.02em]">
                  verified
                </span>{" "}
                coding benchmarks.
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-xl">
                Quinox is a zero-runtime-dependency TypeScript CLI that discovers
                feature opportunities in{" "}
                <code className="font-mono text-[0.92em] text-foreground bg-secondary px-1.5 py-0.5 rounded-sm">
                  colinhacks/zod
                </code>
                , synthesizes self-contained Harbor task packages in detached Git
                worktrees, and proves every test suite inside isolated Docker
                containers.
              </p>
            </div>

            {/* Purposeful Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#quickstart"
                className="control-press inline-flex items-center gap-2 h-11 px-5 rounded-md bg-foreground text-background text-sm font-medium hover:bg-foreground/90"
              >
                <span>Start 4-Step Quickstart</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <Link
                href="/tasks"
                className="control-press inline-flex items-center gap-2 h-11 px-5 rounded-md border border-border-strong bg-card text-foreground text-sm font-medium hover:bg-secondary"
              >
                <span>Browse {stats.totalTasks} Verified Tasks</span>
              </Link>
              <Link
                href="/validation"
                className="inline-flex items-center gap-1.5 h-11 px-3 rounded-md text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <span>Validation Matrix</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            {/* Instant Copyable One-Liner */}
            <div className="w-full rounded-md border border-border bg-card/95 p-2 pl-3.5 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 min-w-0 overflow-x-auto">
                <Terminal
                  className="w-3.5 h-3.5 text-muted-foreground shrink-0"
                  aria-hidden="true"
                />
                <code className="font-mono text-[11.5px] text-foreground whitespace-nowrap">
                  {HERO_COMMAND}
                </code>
              </div>
              <CopyButton
                value={HERO_COMMAND}
                ariaLabel="Copy quinox run command"
                className="shrink-0"
              />
            </div>
          </div>

          {/* Right Signature Animated ASCII Sphere */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="relative w-[270px] h-[270px] sm:w-[340px] sm:h-[340px] lg:w-[410px] lg:h-[410px] flex items-center justify-center pointer-events-none select-none">
              <div
                className="absolute -inset-6 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle, rgba(248,247,243,0.82) 0%, rgba(248,247,243,0.42) 52%, transparent 74%)",
                }}
                aria-hidden="true"
              />
              <div className="relative w-full h-full">
                <AnimatedSphere />
              </div>
            </div>
          </div>
        </div>

        {/* Lower Hero Band: Interactive Pipeline Workbench + Architectural Proof Matrix */}
        <div className="mt-12 lg:mt-14 pt-10 border-t border-border grid lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Interactive Pipeline Workbench (Obsidian Terminal Surface) */}
          <div className="lg:col-span-7 flex">
            <div className="w-full rounded-lg border border-terminal-border bg-terminal-bg text-terminal-fg shadow-lg overflow-hidden flex flex-col">
              {/* Terminal Top Bar */}
              <div className="px-4 py-3 border-b border-terminal-border bg-terminal-surface flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full bg-terminal-accent shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs text-terminal-fg truncate">
                    quinox-pipeline · stage {stage.step}/05
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleReplay}
                    className="control-press inline-flex items-center gap-1 px-2 py-1 rounded-sm border border-terminal-border bg-terminal-bg text-[11px] font-mono text-terminal-muted hover:text-terminal-fg cursor-pointer"
                    aria-label="Replay pipeline stages"
                  >
                    {isAutoPlaying ? (
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Play className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{isAutoPlaying ? "Running" : "Replay"}</span>
                  </button>
                  <CopyButton
                    value={stage.command}
                    variant="terminal"
                    label="Copy"
                    ariaLabel={`Copy ${stage.name} command`}
                    className="px-2 py-1 text-[11px]"
                  />
                </div>
              </div>

              {/* Interactive Stage Selector Tabs */}
              <div
                role="tablist"
                aria-label="Quinox pipeline stages"
                className="grid grid-cols-5 border-b border-terminal-border bg-[#171916]"
              >
                {PIPELINE_STAGES.map((item, idx) => {
                  const selected = idx === activeStageIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setIsAutoPlaying(false);
                        setActiveStageIdx(idx);
                      }}
                      className={cn(
                        "py-2.5 px-1.5 text-center font-mono text-[11px] border-b-2 transition-colors cursor-pointer",
                        selected
                          ? "border-terminal-accent text-terminal-fg bg-terminal-bg font-medium"
                          : "border-transparent text-terminal-muted hover:text-terminal-fg"
                      )}
                    >
                      <span className="block text-[10px] opacity-60">
                        {item.step}
                      </span>
                      <span className="truncate block">
                        {item.name.split(" ")[0]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Live Stage Output */}
              <div className="p-4 sm:p-5 space-y-4 flex-1 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="text-xs font-medium text-terminal-fg">
                    {stage.name} — {stage.tagline}
                  </div>

                  <div
                    className="rounded-md border border-terminal-border bg-[#0F100E] p-3.5 font-mono text-[11.5px] leading-[1.65] overflow-x-auto min-h-[168px]"
                    aria-live="polite"
                  >
                    {stage.terminalLines.map((line, i) => {
                      const isPrompt = line.startsWith("$");
                      const isSuccess = line.startsWith("✓");
                      return (
                        <div
                          key={`${stage.id}-${i}`}
                          className={cn(
                            "whitespace-pre",
                            isPrompt
                              ? "text-terminal-fg font-medium"
                              : isSuccess
                                ? "text-terminal-accent pt-1"
                                : "text-terminal-muted"
                          )}
                        >
                          {line}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Output Artifacts Footer */}
                <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {stage.emits.slice(0, 2).map((artifact) => (
                      <span
                        key={artifact}
                        className="px-2 py-0.5 rounded-sm bg-terminal-surface border border-terminal-border text-terminal-muted"
                      >
                        {artifact}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-terminal-accent">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    exit 0
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Architectural Proof Matrix (2x2 MUJI Specification Cards) */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5 sm:gap-4">
            <div className="rounded-lg border border-border bg-card/95 p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-foreground">
                {stats.totalTasks} / {stats.totalTasks}
              </div>
              <div className="space-y-1">
                <div className="text-sm font-medium text-foreground">
                  Validated Task Packages
                </div>
                <div className="text-xs text-muted-foreground leading-relaxed">
                  {stats.curatedCount} curated blueprints + {stats.dynamicCount} dynamic AST
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card/95 p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-verified">
                0.0 → 1.0
              </div>
              <div className="space-y-1">
                <div className="text-sm font-medium text-foreground">
                  Harbor Reward Matrix
                </div>
                <div className="text-xs text-muted-foreground leading-relaxed">
                  All nop fail (0.0), all oracle pass (1.0), 8/8 mutations caught
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card/95 p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-foreground">
                {stats.totalRegression.toLocaleString()}
              </div>
              <div className="space-y-1">
                <div className="text-sm font-medium text-foreground">
                  Regression Tests Preserved
                </div>
                <div className="text-xs text-muted-foreground leading-relaxed">
                  + {stats.totalFeature} new Vitest + compile-mode feature assertions
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card/95 p-4 sm:p-5 flex flex-col justify-between gap-3">
              <div className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight text-foreground">
                {PROJECT_META.cliUnitTestsPassed} / {PROJECT_META.cliUnitTestsTotal}
              </div>
              <div className="space-y-1">
                <div className="text-sm font-medium text-foreground">
                  CLI Unit Tests Passing
                </div>
                <div className="text-xs text-muted-foreground leading-relaxed">
                  Zero runtime dependencies added to colinhacks/zod
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
