"use client";

import { Search, Sparkles, FileText, GitBranch, ShieldCheck, Package } from "lucide-react";

const features = [
  {
    icon: Search,
    title: "Repository Inspection",
    description:
      "Checks the Zod project, verifies its selected version, and makes sure the existing tests pass before work begins.",
  },
  {
    icon: Sparkles,
    title: "Task Discovery",
    description:
      "Explores the Zod codebase to find useful opportunities for adding new features.",
  },
  {
    icon: FileText,
    title: "Task Specification",
    description:
      "Turns approved ideas into clear instructions, requirements, and examples of how each new feature should work.",
  },
  {
    icon: GitBranch,
    title: "Reference Implementation",
    description:
      "Builds a working version of each feature separately, without changing the original project.",
  },
  {
    icon: ShieldCheck,
    title: "Automated Validation",
    description:
      "Runs automated tests to check that each task works correctly and that incorrect solutions can be detected.",
  },
  {
    icon: Package,
    title: "Task Packaging",
    description:
      "Combines the instructions, working solution, tests, and setup files into a ready-to-use coding task.",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="relative overflow-hidden py-24 lg:py-32 border-t border-foreground/10">
      {/* Subtle ambient CSS background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-foreground/[0.03] blur-3xl animate-subtle-drift"
        />
        <div
          className="absolute -bottom-24 -left-24 w-[380px] h-[380px] rounded-full bg-foreground/[0.025] blur-3xl animate-subtle-drift"
          style={{ animationDelay: "-9s" }}
        />
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-12">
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
