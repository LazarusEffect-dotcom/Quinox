"use client";

const stack = [
  { name: "Zod", role: "Target repository (v4.6.7)" },
  { name: "Harbor 0.25.0", role: "Containerized task harness" },
  { name: "Docker", role: "Isolated execution runtime" },
  { name: "Git", role: "Detached worktrees & diffs" },
  { name: "TypeScript", role: "CLI & type-level tests" },
  { name: "Vitest", role: "Feature & regression runner" },
  { name: "Node.js", role: "Runtime (>= 24.0.0)" },
];

export function IntegrationsSection() {
  return (
    <section id="integrations" className="relative py-24 lg:py-32 border-t border-foreground/10">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="max-w-3xl mb-16">
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-4">
            <span className="w-8 h-px bg-foreground/30" />
            Toolchain & Ecosystem
          </span>
          <h2 className="text-4xl lg:text-6xl font-display tracking-tight">
            Built on standard engineering tools
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
          {stack.map((item) => (
            <div
              key={item.name}
              className="p-5 border border-foreground/15 rounded-xl bg-card flex flex-col justify-between space-y-3"
            >
              <div className="font-mono text-sm font-medium text-foreground">
                {item.name}
              </div>
              <div className="text-xs text-muted-foreground leading-relaxed">
                {item.role}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
