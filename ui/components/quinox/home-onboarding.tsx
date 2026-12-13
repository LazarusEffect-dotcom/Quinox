"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, RotateCcw } from "lucide-react";
import { ONBOARDING_STEPS } from "@/lib/quinox-data";
import { CopyButton } from "./copy-button";
import { Reveal } from "./reveal";
import { cn } from "@/lib/utils";

type OnboardingMode = "curated" | "dynamic" | "spec";

const MODE_LABELS: { id: OnboardingMode; label: string; detail: string }[] = [
  {
    id: "curated",
    label: "Curated Suite (5)",
    detail: "Deep subsystem tasks across core, classic, and mini",
  },
  {
    id: "dynamic",
    label: "Dynamic AST ($0)",
    detail: "Live export diffing & synthesis with zero API cost",
  },
  {
    id: "spec",
    label: "Declarative --spec",
    detail: "Custom JSON feature specification without editing TypeScript",
  },
];

export function HomeOnboarding() {
  const [mode, setMode] = useState<OnboardingMode>("curated");
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [activeStepId, setActiveStepId] = useState<string>(ONBOARDING_STEPS[0].id);

  const completedCount = ONBOARDING_STEPS.filter((s) => completed[s.id]).length;
  const progressPct = Math.round((completedCount / ONBOARDING_STEPS.length) * 100);
  const currentStep =
    ONBOARDING_STEPS.find((s) => s.id === activeStepId) ?? ONBOARDING_STEPS[0];

  const toggleComplete = (stepId: string) => {
    setCompleted((prev) => {
      const nextVal = !prev[stepId];
      const next = { ...prev, [stepId]: nextVal };
      if (nextVal) {
        const idx = ONBOARDING_STEPS.findIndex((s) => s.id === stepId);
        const upcoming = ONBOARDING_STEPS[idx + 1];
        if (upcoming) setActiveStepId(upcoming.id);
      }
      return next;
    });
  };

  return (
    <section
      id="quickstart"
      className="py-18 lg:py-24 border-b border-border bg-secondary/35"
    >
      <Reveal className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        {/* Section Header + Mode Selector */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-3">
            <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
              Guided First Run · Node &gt;= 24 · Docker · Harbor 0.25.x
            </div>
            <h2 className="text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.03em]">
              From clean checkout to verified container in{" "}
              <span className="font-editorial italic font-normal">four</span>{" "}
              steps.
            </h2>
            <p className="text-base text-muted-foreground leading-relaxed">
              Pick a generation workflow and check off milestones as you verify
              Quinox locally. Every command runs without modifying Zod&apos;s
              manifests or lockfiles.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Choose quickstart workflow mode"
            className="inline-flex flex-wrap gap-1 p-1 rounded-md border border-border bg-card w-fit"
          >
            {MODE_LABELS.map((item) => {
              const selected = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setMode(item.id)}
                  className={cn(
                    "control-press px-3 py-1.5 rounded-sm text-xs font-medium cursor-pointer",
                    selected
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Milestone Progress Bar (Duolingo clarity, MUJI restraint) */}
        <div className="mb-8 rounded-lg border border-border bg-card px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-foreground font-medium">
                Quickstart progress ({completedCount} / {ONBOARDING_STEPS.length} milestones)
              </span>
              <span className="text-muted-foreground tabular-nums">
                {progressPct}%
              </span>
            </div>
            <div
              className="h-1.5 w-full rounded-full bg-secondary overflow-hidden"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Quickstart completion progress"
            >
              <div
                className="h-full bg-verified transition-all duration-300 ease-precision"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs text-muted-foreground hidden md:inline">
              {MODE_LABELS.find((m) => m.id === mode)?.detail}
            </span>
            {completedCount > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setCompleted({});
                  setActiveStepId(ONBOARDING_STEPS[0].id);
                }}
                className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Two-Column Milestone Stepper + Active Command Workbench */}
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-2.5">
            {ONBOARDING_STEPS.map((step) => {
              const isDone = Boolean(completed[step.id]);
              const isActive = step.id === currentStep.id;
              return (
                <div
                  key={step.id}
                  className={cn(
                    "surface-interactive rounded-lg border p-4 flex items-start gap-3.5",
                    isActive
                      ? "bg-card border-foreground"
                      : "bg-card/80 border-border hover:bg-card"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleComplete(step.id)}
                    aria-label={
                      isDone
                        ? `Mark step ${step.number} incomplete`
                        : `Mark step ${step.number} complete`
                    }
                    aria-pressed={isDone}
                    className={cn(
                      "control-press mt-0.5 w-6 h-6 rounded-sm border flex items-center justify-center shrink-0 cursor-pointer font-mono text-xs",
                      isDone
                        ? "bg-verified border-verified text-white"
                        : isActive
                          ? "border-foreground text-foreground bg-secondary"
                          : "border-border-strong text-muted-foreground bg-background hover:border-foreground"
                    )}
                  >
                    {isDone ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      step.number
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveStepId(step.id)}
                    className="flex-1 text-left space-y-1 cursor-pointer min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "text-sm font-medium",
                          isDone
                            ? "text-muted-foreground line-through decoration-border-strong"
                            : "text-foreground"
                        )}
                      >
                        {step.title}
                      </span>
                      <span className="font-mono text-[11px] text-subtle-foreground shrink-0">
                        {step.estimate}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {step.why}
                    </p>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Active Step Command & Verification Output */}
          <div className="lg:col-span-7 rounded-lg border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
                  Step 0{currentStep.number} of 0{ONBOARDING_STEPS.length} ·{" "}
                  {mode} mode
                </div>
                <h3 className="text-base font-semibold text-foreground mt-0.5">
                  {currentStep.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => toggleComplete(currentStep.id)}
                className={cn(
                  "control-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium cursor-pointer",
                  completed[currentStep.id]
                    ? "bg-verified-bg border-verified-border text-verified"
                    : "bg-secondary border-border text-foreground hover:border-border-strong"
                )}
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {completed[currentStep.id] ? "Milestone done" : "Mark step done"}
                </span>
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-md border border-terminal-border bg-terminal-bg text-terminal-fg overflow-hidden">
                <div className="px-3.5 py-2 border-b border-terminal-border bg-terminal-surface flex items-center justify-between">
                  <span className="font-mono text-[11px] text-terminal-muted">
                    Shell command
                  </span>
                  <CopyButton
                    value={currentStep.commands[mode]}
                    variant="terminal"
                    ariaLabel={`Copy step ${currentStep.number} command`}
                    className="py-1 px-2 text-[11px]"
                  />
                </div>
                <pre className="p-4 font-mono text-xs leading-relaxed overflow-x-auto text-terminal-fg">
                  {currentStep.commands[mode]}
                </pre>
              </div>

              <div className="space-y-1.5">
                <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
                  Expected confirmation
                </div>
                <pre className="p-3.5 rounded-md bg-secondary/70 border border-border font-mono text-xs text-muted-foreground overflow-x-auto leading-relaxed">
                  {currentStep.expectedOutput[mode]}
                </pre>
              </div>

              <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-xs text-verified font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Outcome: {currentStep.milestone}</span>
                </div>

                <Link
                  href="/cli"
                  className="inline-flex items-center gap-1 text-xs font-medium text-foreground hover:underline"
                >
                  <span>Customize flags in CLI Workbench</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              {completedCount === ONBOARDING_STEPS.length ? (
                <div
                  role="status"
                  className="rounded-md border border-verified-border bg-verified-bg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-verified"
                >
                  <span className="font-medium">
                    All 4 quickstart milestones checked — ready to test live publishing to this website&apos;s `/api/v1/tasks` endpoint.
                  </span>
                  <Link
                    href="/cli#api-receiver"
                    className="font-mono underline font-semibold"
                  >
                    Open Publish Receiver →
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
