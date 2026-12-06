"use client";

import { TASKS } from "@/lib/quinox-data";
import { Reveal } from "./reveal";

export function ValidationMatrixSection() {
  return (
    <section id="validation" className="relative py-24 lg:py-32 border-t border-foreground/10">
      <Reveal className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="max-w-3xl mb-16">
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-4">
            <span className="w-8 h-px bg-foreground/30" />
            Harbor 0.25.0 Validation Matrix
          </span>
          <h2 className="text-[clamp(2rem,4vw,3.25rem)] font-medium leading-[1.1] tracking-[-0.03em] mb-6">
            Proven in isolated Docker containers
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Every task package is verified against two standard Harbor passes plus semantic
            mutation controls to prove tests fail when behaviour is absent or broken.
          </p>
        </div>

        {/* Three validation pass cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-16">
          <div className="p-6 border border-foreground/15 rounded-xl bg-card space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Baseline (nop)
              </span>
              <span className="font-mono text-sm font-medium px-2.5 py-0.5 rounded-full border border-foreground/20">
                reward: 0.0
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Leaves the repository untouched. Feature tests fail while all existing regression
              tests remain passing.
            </p>
            <pre className="text-xs font-mono bg-secondary p-3 rounded-lg overflow-x-auto">
              harbor run -p &lt;task_dir&gt; -a nop -k 1 -o &lt;out_dir&gt; --no-delete -y
            </pre>
          </div>

          <div className="p-6 border border-foreground/15 rounded-xl bg-card space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Reference (oracle)
              </span>
              <span className="font-mono text-sm font-medium px-2.5 py-0.5 rounded-full bg-foreground text-background">
                reward: 1.0
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Applies the reference patch. Both new feature tests and existing regression tests
              pass, plus <span className="font-mono">nub run build</span>.
            </p>
            <pre className="text-xs font-mono bg-secondary p-3 rounded-lg overflow-x-auto">
              harbor run -p &lt;task_dir&gt; -a oracle -k 1 -o &lt;out_dir&gt; --no-delete -y
            </pre>
          </div>

          <div className="p-6 border border-foreground/15 rounded-xl bg-card space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Semantic Mutation
              </span>
              <span className="font-mono text-sm font-medium px-2.5 py-0.5 rounded-full border border-foreground/20">
                reward &lt; 1.0
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Applies a deliberately flawed implementation that compiles cleanly and passes
              regressions, proving feature tests catch real behavioral defects.
            </p>
            <pre className="text-xs font-mono bg-secondary p-3 rounded-lg overflow-x-auto">
              quinox check --task &lt;task_dir&gt; --repo ../zod-repo --mutate
            </pre>
          </div>
        </div>

        {/* 8-Task Validation Table */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-muted-foreground">
          <span>Mutation reward: lower = tests catch more defects (≤0.40 strong, 0.41–0.70 moderate, &gt;0.70 weak).</span>
          <span>Harbor 0.25.0 · Verified Dec 2026</span>
        </div>
        <div className="border border-foreground/15 rounded-xl bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-foreground/10 text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  <th className="py-4 px-6 sticky left-0 bg-card z-10">Task</th>
                  <th className="py-4 px-4">Type</th>
                  <th className="py-4 px-4 text-right">NOP</th>
                  <th className="py-4 px-4 text-right">Oracle</th>
                  <th className="py-4 px-4 text-right">Mutation</th>
                  <th className="py-4 px-4 text-right">Regression</th>
                  <th className="py-4 px-6 text-right">Feature</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-foreground/10 text-sm">
                {TASKS.map((task) => {
                  const barColor =
                    task.mutationReward <= 0.4
                      ? "bg-emerald-600"
                      : task.mutationReward <= 0.7
                        ? "bg-amber-500"
                        : "bg-rose-500";
                  return (
                    <tr key={task.id} className="hover:bg-secondary/50 transition-colors">
                      <td className="py-4 px-6 font-mono font-medium text-foreground sticky left-0 bg-card">
                        {task.id}
                      </td>
                      <td className="py-4 px-4">
                        <span className="px-2.5 py-0.5 text-xs font-mono border border-foreground/20 rounded-full text-muted-foreground capitalize">
                          {task.type}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-right font-mono tabular-nums">
                        {task.nopReward.toFixed(1)}
                      </td>
                      <td className="py-4 px-4 text-right font-mono font-medium tabular-nums">
                        {task.oracleReward.toFixed(1)}
                      </td>
                      <td
                        className="py-4 px-4 text-right font-mono tabular-nums"
                        title={task.mutationNote}
                      >
                        <div className="inline-flex items-center justify-end gap-2">
                          <span>{task.mutationReward}</span>
                          <span className="w-12 h-1.5 rounded-full bg-secondary overflow-hidden inline-block">
                            <span
                              className={`block h-full ${barColor}`}
                              style={{ width: `${Math.round(task.mutationReward * 100)}%` }}
                            />
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right font-mono text-xs text-muted-foreground tabular-nums">
                        {task.regressionPassed}/{task.regressionTotal}
                      </td>
                      <td className="py-4 px-6 text-right font-mono text-xs text-muted-foreground tabular-nums">
                        {task.featurePassed}/{task.featureTotal}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
