"use client";

export function FooterSection() {
  return (
    <footer className="relative py-12 border-t border-foreground/10">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <span className="font-display text-xl tracking-tight">Quinox</span>
          <span className="text-xs font-mono text-muted-foreground">
            CLI v1.0.0 · Zod v4.6.7 · Harbor 0.25.0
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
          <a href="#how-it-works" className="hover:text-foreground transition-colors">
            Pipeline
          </a>
          <a href="#tasks" className="hover:text-foreground transition-colors">
            Tasks
          </a>
          <a href="#validation" className="hover:text-foreground transition-colors">
            Validation
          </a>
          <a href="#developers" className="hover:text-foreground transition-colors">
            CLI
          </a>
          <a
            href="https://github.com/colinhacks/zod"
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground transition-colors font-mono text-xs"
          >
            colinhacks/zod
          </a>
        </div>
      </div>
    </footer>
  );
}
