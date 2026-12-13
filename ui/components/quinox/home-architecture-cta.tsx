import Link from "next/link";
import {
  ArrowRight,
  Container,
  GitBranch,
  KeyRound,
  Lock,
  Terminal,
} from "lucide-react";
import { DOCKERFILE_SNIPPET } from "@/lib/quinox-data";
import { CopyButton } from "./copy-button";
import { Reveal } from "./reveal";

const GUARANTEES = [
  {
    icon: Container,
    title: "SHA-256 Digest-Pinned Dockerfiles",
    description:
      "Every task shares an identical digest-pinned node:24.13.0-bookworm-slim base image and nub@0.8.3 install, passing harbor lint unpinned-image checks with instant layer reuse.",
  },
  {
    icon: GitBranch,
    title: "Detached Git Worktrees",
    description:
      "quinox prepare-worktrees isolates base, reference, and mutation builds outside the main checkout so your target Zod tree stays spotless.",
  },
  {
    icon: KeyRound,
    title: "Zero Secrets on Disk",
    description:
      "quinox connect writes only the HTTPS endpoint URL and token env var name to ~/.quinox/config.json (0600). Raw API keys are never persisted or logged.",
  },
  {
    icon: Lock,
    title: "Blind Benchmark Publishing",
    description:
      "POST /api/v1/tasks omits solution/reference.patch by default, keeping reference implementations separated from evaluated coding agents unless --include-solution is explicit.",
  },
];

export function HomeArchitectureCta() {
  return (
    <section className="py-18 lg:py-24">
      <Reveal className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 space-y-16">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
                Engineering Hygiene &amp; Reproducibility
              </div>
              <h2 className="text-[clamp(1.75rem,3.4vw,2.65rem)] font-semibold leading-[1.1] tracking-[-0.03em]">
                Built for blind evaluation and clean container replay.
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {GUARANTEES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-lg border border-border bg-card p-4 space-y-2"
                  >
                    <Icon
                      className="w-4 h-4 text-foreground"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-lg border border-terminal-border bg-terminal-bg text-terminal-fg overflow-hidden">
              <div className="px-4 py-3 border-b border-terminal-border bg-terminal-surface flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-xs text-terminal-muted">
                  <Container className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>tasks/*/environment/Dockerfile</span>
                </div>
                <CopyButton
                  value={DOCKERFILE_SNIPPET}
                  variant="terminal"
                  ariaLabel="Copy shared Harbor Dockerfile"
                  className="py-1 px-2 text-[11px]"
                />
              </div>
              <pre className="p-4 sm:p-5 font-mono text-[11.5px] leading-[1.65] overflow-x-auto text-terminal-fg/90">
                {DOCKERFILE_SNIPPET}
              </pre>
            </div>
          </div>
        </div>

        {/* Clean Editorial Closing Call to Action */}
        <div className="rounded-lg border border-border bg-card architectural-grid p-8 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
              Interactive CLI &amp; Live API Contract
            </div>
            <h2 className="text-[clamp(1.65rem,3vw,2.35rem)] font-semibold leading-[1.12] tracking-[-0.03em]">
              Build custom commands or test{" "}
              <code className="font-mono font-medium text-[0.85em] bg-secondary px-2 py-0.5 rounded-sm">
                POST /api/v1/tasks
              </code>{" "}
              locally.
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Use the CLI Workbench to compose validated flags, inspect blind vs.
              full JSON payloads, or receive live{" "}
              <code className="font-mono text-xs text-foreground">quinox publish</code>{" "}
              uploads against this running Next.js server.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/cli"
              className="control-press inline-flex items-center gap-2 h-11 px-5 rounded-md bg-foreground text-background text-sm font-medium hover:bg-foreground/90"
            >
              <Terminal className="w-4 h-4" aria-hidden="true" />
              <span>Open CLI Workbench</span>
            </Link>
            <Link
              href="/tasks"
              className="control-press inline-flex items-center gap-2 h-11 px-5 rounded-md border border-border-strong bg-card text-foreground text-sm font-medium hover:bg-secondary"
            >
              <span>Inspect All Tasks</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
