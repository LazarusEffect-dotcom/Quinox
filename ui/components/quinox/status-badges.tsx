import { CheckCircle2, Cpu, Layers, ShieldAlert, ShieldCheck } from "lucide-react";
import type { MutationStrength, TaskDifficulty, TaskOrigin } from "@/lib/quinox-data";
import { cn } from "@/lib/utils";

export function OriginBadge({
  type,
  family,
}: {
  type: TaskOrigin;
  family?: string;
}) {
  const isDynamic = type === "dynamic";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border font-mono text-[11px] font-medium",
        isDynamic
          ? "bg-info-bg border-info-border text-info"
          : "bg-secondary border-border text-foreground"
      )}
    >
      {isDynamic ? (
        <Cpu className="w-3 h-3" aria-hidden="true" />
      ) : (
        <Layers className="w-3 h-3" aria-hidden="true" />
      )}
      <span>{isDynamic ? `Dynamic${family ? ` · ${family}` : ""}` : "Curated"}</span>
    </span>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: TaskDifficulty }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-sm border border-border bg-card font-mono text-[11px] capitalize text-muted-foreground">
      {difficulty}
    </span>
  );
}

export function MutationBadge({
  reward,
  strength,
}: {
  reward: number;
  strength: MutationStrength;
}) {
  const config = {
    strong: {
      label: "Strong catch",
      className: "bg-verified-bg border-verified-border text-verified",
      Icon: ShieldCheck,
    },
    moderate: {
      label: "Moderate catch",
      className: "bg-caution-bg border-caution-border text-caution",
      Icon: ShieldCheck,
    },
    upper: {
      label: "Edge catch",
      className: "bg-alert-bg border-alert-border text-destructive",
      Icon: ShieldAlert,
    },
  }[strength];

  const Icon = config.Icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border font-mono text-[11px] tabular-nums",
        config.className
      )}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>{reward.toFixed(4)}</span>
      <span className="hidden sm:inline opacity-80">· {config.label}</span>
    </span>
  );
}

export function VerifiedReadyBadge() {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border border-verified-border bg-verified-bg text-verified font-mono text-[11px] font-medium">
      <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>Ready</span>
    </span>
  );
}
