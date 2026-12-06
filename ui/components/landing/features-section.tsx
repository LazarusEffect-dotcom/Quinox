"use client";

import { Search, Sparkles, FileText, GitBranch, ShieldCheck, Package } from "lucide-react";

const features = [
  {
    icon: Search,
    title: "Repository Inspection",
    description:
      "Verifies .git metadata, pinned commit SHA (b500a2ee), package manifests, nub@0.8.3 toolchain, and baseline test health.",
  },
  {
    icon: Sparkles,
    title: "Task Discovery",
    description:
      "Scans live Zod v4 source trees at zero cost to detect classic/mini parity gaps and synthesize new feature opportunities.",
  },
  {
    icon: FileText,
    title: "Task Specification",
    description:
      "Converts approved opportunities into self-contained instruction.md requirements, acceptance criteria, and edge cases.",
  },
  {
    icon: GitBranch,
    title: "Reference Implementation",
    description:
      "Builds reference solutions in isolated detached Git worktrees and captures minimal, clean unified diffs.",
  },
  {
    icon: ShieldCheck,
    title: "Automated Validation",
    description:
      "Runs Harbor 0.25.0 nop (0.0), oracle (1.0), and semantic mutation controls inside isolated Docker containers.",
  },
  {
    icon: Package,
    title: "Task Packaging",
    description:
      "Emits Harbor-compliant task bundles with task.toml, Dockerfile, fail_to_pass.json, pass_to_pass.json, and validation/report.json.",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="relative py-24 lg:py-32 border-t border-foreground/10">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="max-w-3xl mb-16">
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-4">
            <span className="w-8 h-px bg-foreground/30" />
            Core Capabilities
          </span>
          <h2 className="text-4xl lg:text-6xl font-display tracking-tight mb-6">
            Built for deterministic task generation
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Every stage of the Quinox pipeline is grounded in real repository files,
            pinned commits, and automated container verification.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="p-8 border border-foreground/15 rounded-xl bg-card hover:border-foreground/30 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg border border-foreground/15 flex items-center justify-center mb-6">
                  <Icon className="w-5 h-5 text-foreground" />
                </div>
                <h3 className="text-xl font-display tracking-tight mb-3">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
