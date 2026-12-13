import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PROJECT_META } from "@/lib/quinox-data";

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-border bg-background/85 backdrop-blur-[2px]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-12 lg:py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-6 h-6 rounded-sm bg-foreground text-background flex items-center justify-center font-mono text-[11px] font-semibold"
                aria-hidden="true"
              >
                Qx
              </span>
              <span className="font-semibold text-sm tracking-[-0.01em]">
                Quinox CLI
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                v{PROJECT_META.version}
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
              Automated Harbor {PROJECT_META.harborVersion} coding task factory for{" "}
              <span className="font-mono text-foreground">{PROJECT_META.targetRepoShort}</span>{" "}
              ({PROJECT_META.targetVersion}). Zero runtime dependencies added to target codebases.
            </p>
            <div className="pt-1 font-mono text-xs text-subtle-foreground">
              Base commit:{" "}
              <span className="text-foreground">{PROJECT_META.baseCommitShort}</span> ·{" "}
              Verified {PROJECT_META.verifiedDate}
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
              Workspace
            </div>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Overview
                </Link>
              </li>
              <li>
                <Link
                  href="/tasks"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Tasks Explorer (8)
                </Link>
              </li>
              <li>
                <Link
                  href="/validation"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Harbor Validation Matrix
                </Link>
              </li>
              <li>
                <Link
                  href="/cli"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  CLI Workbench & API
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
              Repositories & Standards
            </div>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href={PROJECT_META.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <span>LazarusEffect-dotcom/Quinox</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={PROJECT_META.targetRepo}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <span>colinhacks/zod (v4.6.7)</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
              <li className="font-mono text-xs text-subtle-foreground pt-1">
                Innodata AI Hackathon · Track 1 · Harbor {PROJECT_META.harborVersion}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
