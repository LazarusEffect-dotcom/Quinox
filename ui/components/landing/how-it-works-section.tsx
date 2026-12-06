"use client";

import { Reveal } from "./reveal";

const steps = [
  {
    step: "01",
    title: "Repository Inspection",
    description:
      "quinox inspect verifies .git, git rev-parse HEAD, clean worktree status, and emits repository.json and repository-map.json.",
  },
  {
    step: "02",
    title: "Opportunity Discovery",
    description:
      "quinox discover scans live Zod v4 core, classic, and mini sources to surface parity gaps and feature candidates.",
  },
  {
    step: "03",
    title: "Task Planning & Approval",
    description:
      "quinox plan verifies candidates do not exist upstream, scores a 6-dimension rubric, and awaits human review.",
  },
  {
    step: "04",
    title: "Specification Validation",
    description:
      "quinox validate-spec checks task.toml, base_commit, LF script endings, and runs harbor lint with zero solution leaks.",
  },
  {
    step: "05",
    title: "Reference Implementation",
    description:
      "quinox generate creates isolated Git worktrees at the pinned commit and captures clean reference.patch diffs.",
  },
  {
    step: "06",
    title: "Test Generation",
    description:
      "Generates TypeScript Vitest feature tests alongside fail_to_pass.json and pass_to_pass.json regression manifests.",
  },
  {
    step: "07",
    title: "Independent Validation",
    description:
      "quinox check --mutate runs Harbor 0.25.0 nop (0.0), oracle (1.0), and semantic mutation controls in Docker.",
  },
  {
    step: "08",
    title: "Packaging & Publishing",
    description:
      "Bundles Harbor-ready task directories and optionally publishes blind-evaluation payloads via quinox publish.",
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="relative py-24 lg:py-32 border-t border-foreground/10">
      <Reveal className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="max-w-3xl mb-16">
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-4">
            <span className="w-8 h-px bg-foreground/30" />
            Automated Pipeline
          </span>
          <h2 className="text-[clamp(2rem,4vw,3.25rem)] font-medium leading-[1.1] tracking-[-0.03em] mb-6">
            From repository to validated task
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            An 8-stage pipeline that keeps specification, reference implementation,
            tests, and validation evidence strictly separated.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((item, idx) => (
            <div
              key={item.step}
              className="reveal-item card-hover p-6 border border-foreground/15 rounded-xl bg-card flex flex-col justify-between space-y-4 hover:border-foreground/30"
              style={{ transitionDelay: `${idx * 60}ms` }}
            >
              <div className="font-mono text-xs text-muted-foreground">
                STEP {item.step}
              </div>
              <div>
                <h3 className="text-lg font-medium leading-[1.3] tracking-[-0.02em] mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
