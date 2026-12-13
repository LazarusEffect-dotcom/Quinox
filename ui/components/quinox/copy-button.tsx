"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
  ariaLabel?: string;
  variant?: "light" | "terminal" | "subtle";
  className?: string;
}

export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  ariaLabel = "Copy to clipboard",
  variant = "light",
  className,
}: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
      window.setTimeout(() => setStatus("idle"), 1800);
    } catch {
      setStatus("error");
      window.setTimeout(() => setStatus("idle"), 2000);
    }
  };

  const styles = {
    light:
      "border border-border bg-card text-foreground hover:bg-secondary hover:border-border-strong",
    terminal:
      "border border-terminal-border bg-terminal-surface text-terminal-fg hover:bg-[#252824] hover:border-[#3F433C]",
    subtle:
      "border border-transparent bg-transparent text-muted-foreground hover:text-foreground hover:bg-secondary",
  }[variant];

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={status === "copied" ? copiedLabel : ariaLabel}
      className={cn(
        "control-press inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-mono font-medium cursor-pointer select-none",
        styles,
        className
      )}
    >
      {status === "copied" ? (
        <>
          <Check
            className={cn(
              "w-3.5 h-3.5",
              variant === "terminal" ? "text-terminal-accent" : "text-verified"
            )}
            aria-hidden="true"
          />
          <span>{copiedLabel}</span>
        </>
      ) : status === "error" ? (
        <span>Copy failed</span>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
