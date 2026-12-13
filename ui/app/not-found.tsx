import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-24 text-center space-y-5">
      <div className="inline-flex items-center justify-center w-11 h-11 rounded-md border border-border bg-card mx-auto">
        <Compass className="w-5 h-5 text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
        Error 404
      </div>
      <h1 className="text-3xl font-semibold tracking-[-0.03em]">
        Page or task package not found
      </h1>
      <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
        The requested route does not match any verified Quinox benchmark page or
        task ID.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/tasks"
          className="control-press inline-flex items-center gap-2 h-10 px-4 rounded-md bg-foreground text-background text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Browse Validated Tasks</span>
        </Link>
        <Link
          href="/"
          className="control-press inline-flex items-center gap-2 h-10 px-4 rounded-md border border-border-strong bg-card text-foreground text-sm font-medium hover:bg-secondary"
        >
          <span>Return Home</span>
        </Link>
      </div>
    </div>
  );
}
