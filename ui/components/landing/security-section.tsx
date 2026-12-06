"use client";

const safeguards = [
  {
    title: "Pinned Repository Base Commit",
    detail: "Every task records the exact 40-character SHA in task.toml under base_commit.",
  },
  {
    title: "Isolated Git Worktrees",
    detail: "Reference and mutation patches are built in detached worktrees, leaving the base repo untouched.",
  },
  {
    title: "Docker Execution Environments",
    detail: "Harbor 0.25.0 runs all nop, oracle, and mutation checks inside isolated Linux containers.",
  },
  {
    title: "Feature & Regression Separation",
    detail: "pass_to_pass suites run before staging new feature tests to prevent typecheck cross-contamination.",
  },
  {
    title: "Negative-Control Validation",
    detail: "Semantic mutations verify that tests catch deliberately broken implementations.",
  },
  {
    title: "No Solution Leakage",
    detail: "validate-spec and blind publish mode ensure instruction.md never leaks reference patches.",
  },
  {
    title: "Credential-Safe Handling",
    detail: "Origin URLs are sanitized and API tokens remain in environment variables, never saved on disk.",
  },
  {
    title: "Human Approval Gates",
    detail: "Curated and planned candidates support human review before reference implementation.",
  },
];

export function SecuritySection() {
  return (
    <section id="security" className="relative py-24 lg:py-32 border-t border-foreground/10">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="max-w-3xl mb-16">
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-4">
            <span className="w-8 h-px bg-foreground/30" />
            Reliability & Hygiene
          </span>
          <h2 className="text-4xl lg:text-6xl font-display tracking-tight">
            Reproducible by design
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {safeguards.map((item) => (
            <div
              key={item.title}
              className="p-6 border border-foreground/15 rounded-xl bg-card space-y-2"
            >
              <h3 className="text-base font-display tracking-tight text-foreground">
                {item.title}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
