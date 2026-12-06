"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, CheckCircle2, FileCode2, GitCommit } from "lucide-react";
import { TASKS, type TaskPackage } from "@/lib/quinox-data";
import { Reveal } from "./reveal";

export function GeneratedTasksSection() {
  const [filter, setFilter] = useState<"all" | "curated" | "dynamic">("all");
  const [expandedId, setExpandedId] = useState<string | null>(TASKS[0].id);

  const filteredTasks = TASKS.filter((task) =>
    filter === "all" ? true : task.type === filter
  );

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <section id="tasks" className="relative py-24 lg:py-32 border-t border-foreground/10">
      <Reveal className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-16">
          <div>
            <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-4">
              <span className="w-8 h-px bg-foreground/30" />
              Generated Tasks Explorer
            </span>
            <h2 className="text-[clamp(2rem,4vw,3.25rem)] font-medium leading-[1.1] tracking-[-0.03em]">
              8 validated Zod tasks
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter tasks by type"
            className="flex items-center gap-2 border border-foreground/15 rounded-full p-1 w-fit"
          >
            {(["all", "curated", "dynamic"] as const).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={filter === tab}
                onClick={() => setFilter(tab)}
                className={`px-4 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider transition-colors ${
                  filter === tab
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab === "all" ? "All (8)" : tab === "curated" ? "Curated (5)" : "Dynamic (3)"}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredTasks.map((task: TaskPackage) => {
            const isExpanded = expandedId === task.id;
            return (
              <div
                key={task.id}
                className="card-hover border border-foreground/15 rounded-xl bg-card hover:border-foreground/30"
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(task.id)}
                  aria-expanded={isExpanded}
                  className="w-full text-left p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-sm font-medium text-foreground">
                        {task.id}
                      </span>
                      <span className="px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider border border-foreground/20 rounded-full text-muted-foreground">
                        {task.type}
                        {task.family ? ` · ${task.family}` : ""}
                      </span>
                      <span className="px-2.5 py-0.5 text-[11px] font-mono border border-foreground/20 rounded-full text-muted-foreground">
                        {task.surface}
                      </span>
                    </div>
                    <h3 className="text-xl font-medium leading-[1.3] tracking-[-0.02em]">
                      {task.title}
                    </h3>
                    <p className="text-sm text-muted-foreground max-w-3xl">
                      {task.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-6 shrink-0">
                    <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground tabular-nums">
                      <CheckCircle2 className="w-4 h-4 text-foreground" />
                      <span>
                        NOP {task.nopReward.toFixed(1)} → Oracle {task.oracleReward.toFixed(1)} → Mut {task.mutationReward}
                      </span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-6 lg:px-8 pb-8 pt-4 border-t border-foreground/10 grid md:grid-cols-3 gap-6 text-sm">
                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                        Base Commit & Surface
                      </div>
                      <div className="flex items-center gap-2 font-mono text-xs text-foreground">
                        <GitCommit className="w-3.5 h-3.5 shrink-0" />
                        <span title={task.baseCommit}>{task.baseCommit.slice(0, 7)}…</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Category: <span className="font-mono text-foreground">{task.category}</span>
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                        Harbor Validation
                      </div>
                      <div className="font-mono text-xs space-y-1">
                        <div>
                          nop: <span className="text-foreground">{task.nopReward.toFixed(1)}</span> ({task.regressionPassed}/{task.regressionTotal} reg, 0/{task.featureTotal} feat)
                        </div>
                        <div>
                          oracle: <span className="text-foreground">{task.oracleReward.toFixed(1)}</span> ({task.regressionPassed}/{task.regressionTotal} reg, {task.featurePassed}/{task.featureTotal} feat)
                        </div>
                        <div>
                          mutation: <span className="text-foreground">{task.mutationReward}</span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">{task.mutationNote}</p>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                        Package Artifacts
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {task.artifacts.map((artifact) => (
                          <span
                            key={artifact}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono bg-secondary rounded border border-foreground/10"
                          >
                            <FileCode2 className="w-3 h-3" />
                            {artifact}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Reveal>
    </section>
  );
}
