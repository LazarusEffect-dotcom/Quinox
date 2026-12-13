"use client";

import { useState } from "react";
import { Check, FileJson2, Terminal } from "lucide-react";
import { PIPELINE_STAGES } from "@/lib/quinox-data";
import { CopyButton } from "./copy-button";
import { Reveal } from "./reveal";
import { cn } from "@/lib/utils";

export function HomePipeline() {
  const [selectedId, setSelectedId] = useState(PIPELINE_STAGES[0].id);
  const current =
    PIPELINE_STAGES.find((stage) => stage.id === selectedId) ??
    PIPELINE_STAGES[0];

  return (
    <section id="pipeline" className="py-18 lg:py-24 border-b border-border">
      <Reveal className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10">
        <div className="max-w-2xl space-y-3 mb-12">
          <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
            Deterministic Architecture
          </div>
          <h2 className="text-[clamp(1.75rem,3.4vw,2.75rem)] font-semibold leading-[1.1] tracking-[-0.03em]">
            Five strict boundaries between source and proof.
          </h2>
          <p className="text-base text-muted-foreground leading-relaxed">
            Each stage emits explicit JSON artifacts and fails loudly on dirty
            state, anchor drift, or solution leakage. Select a stage to inspect
            its contract.
          </p>
        </div>

        {/* Interactive Stage Selector Bar */}
        <div
          role="tablist"
          aria-label="Architectural pipeline stages"
          className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-6"
        >
          {PIPELINE_STAGES.map((stage) => {
            const active = stage.id === current.id;
            return (
              <button
                key={stage.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedId(stage.id)}
                className={cn(
                  "surface-interactive text-left p-4 rounded-lg border cursor-pointer flex flex-col justify-between gap-3",
                  active
                    ? "bg-foreground text-background border-foreground"
                    : "bg-card text-foreground border-border hover:border-border-strong"
                )}
              >
                <div className="flex items-center justify-between w-full">
                  <span
                    className={cn(
                      "font-mono text-xs tabular-nums",
                      active ? "text-background/70" : "text-subtle-foreground"
                    )}
                  >
                    {stage.step}
                  </span>
                  <span
                    className={cn(
                      "w-1.5 h-1.5 rounded-full",
                      active ? "bg-terminal-accent" : "bg-border-strong"
                    )}
                    aria-hidden="true"
                  />
                </div>
                <div>
                  <div className="text-sm font-semibold tracking-[-0.01em]">
                    {stage.name}
                  </div>
                  <div
                    className={cn(
                      "text-xs mt-1 line-clamp-2",
                      active ? "text-background/75" : "text-muted-foreground"
                    )}
                  >
                    {stage.tagline}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Synchronized Stage Monograph Panel */}
        <div className="rounded-lg border border-border bg-card p-6 lg:p-8 grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <div className="font-mono text-xs text-subtle-foreground uppercase tracking-wider">
                Stage {current.step} · {current.name}
              </div>
              <h3 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
                {current.tagline}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {current.description}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
                Enforced Guarantees
              </div>
              <ul className="space-y-2">
                {current.guarantees.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-foreground"
                  >
                    <Check
                      className="w-4 h-4 text-verified shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
                Emitted Artifacts
              </div>
              <div className="flex flex-wrap gap-2">
                {current.emits.map((file) => (
                  <span
                    key={file}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-border bg-secondary font-mono text-xs text-foreground"
                  >
                    <FileJson2 className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
                    {file}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="rounded-md border border-terminal-border bg-terminal-bg text-terminal-fg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-terminal-border bg-terminal-surface flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 font-mono text-xs text-terminal-muted">
                  <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Command &amp; trace</span>
                </div>
                <CopyButton
                  value={current.command}
                  variant="terminal"
                  ariaLabel={`Copy ${current.name} command`}
                  className="py-1 px-2 text-[11px]"
                />
              </div>
              <div className="p-4 font-mono text-xs leading-[1.7] overflow-x-auto">
                {current.terminalLines.map((line, i) => (
                  <div
                    key={`${current.id}-detail-${i}`}
                    className={cn(
                      "whitespace-pre",
                      line.startsWith("$")
                        ? "text-terminal-fg font-medium"
                        : line.startsWith("✓")
                          ? "text-terminal-accent pt-1"
                          : "text-terminal-muted"
                    )}
                  >
                    {line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
