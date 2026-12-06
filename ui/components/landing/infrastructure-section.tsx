"use client";

import { Reveal } from "./reveal";

const flowNodes = [
  "colinhacks/zod (v4.6.7)",
  "Quinox CLI Pipeline",
  "Task Specification",
  "Reference Patch",
  "Vitest Suite",
  "Harbor 0.25.0 + Docker",
  "Validation Evidence",
  "Task Package",
];

export function InfrastructureSection() {
  return (
    <section id="infrastructure" className="relative py-24 lg:py-32 border-t border-foreground/10">
      <Reveal className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="max-w-3xl mb-16">
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-4">
            <span className="w-8 h-px bg-foreground/30" />
            Architecture & Isolation
          </span>
          <h2 className="text-[clamp(2rem,4vw,3.25rem)] font-medium leading-[1.1] tracking-[-0.03em] mb-6">
            Clean separation from target source
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Quinox runs outside the Zod monorepo with zero runtime dependencies added to
            Zod. Every reference build and Harbor check executes in isolated Git worktrees
            and Linux Docker containers.
          </p>
        </div>

        {/* Conceptual flow diagram */}
        <div className="p-6 lg:p-8 border border-foreground/15 rounded-xl bg-card mb-8">
          <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-6">
            Execution Flow
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {flowNodes.map((node, idx) => (
              <div key={node} className="flex items-center gap-3">
                <span className="px-3.5 py-2 rounded-lg border border-foreground/15 bg-secondary font-mono text-xs text-foreground">
                  {node}
                </span>
                {idx < flowNodes.length - 1 && (
                  <span className="font-mono text-muted-foreground">→</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-6 border border-foreground/15 rounded-xl bg-card space-y-2">
            <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Pinned Base Commit
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Every task pins <span className="font-mono text-foreground">b500a2ee95134f81d74da7911d7378dd2853d042</span>{" "}
              (tag <span className="font-mono text-foreground">v4.6.7</span>) in{" "}
              <span className="font-mono text-foreground">task.toml</span>.
            </p>
          </div>
          <div className="p-6 border border-foreground/15 rounded-xl bg-card space-y-2">
            <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Detached Git Worktrees
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              <span className="font-mono text-foreground">quinox prepare-worktrees</span>{" "}
              isolates <span className="font-mono">base</span>,{" "}
              <span className="font-mono">reference</span>, and{" "}
              <span className="font-mono">mutation</span> worktrees without touching the main checkout.
            </p>
          </div>
          <div className="p-6 border border-foreground/15 rounded-xl bg-card space-y-2">
            <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Docker + Vitest Runner
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Harbor builds each task&apos;s <span className="font-mono text-foreground">Dockerfile</span>{" "}
              and runs Vitest (<span className="font-mono">zod</span> +{" "}
              <span className="font-mono">compile-mode</span>) plus <span className="font-mono">tsc</span>.
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
