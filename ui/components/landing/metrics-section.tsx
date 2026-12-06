"use client";

import { METRICS } from "@/lib/quinox-data";

export function MetricsSection() {
  return (
    <section id="metrics" className="relative py-24 lg:py-32 border-t border-foreground/10">
      <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="max-w-3xl mb-16">
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-4">
            <span className="w-8 h-px bg-foreground/30" />
            Verified Evidence
          </span>
          <h2 className="text-4xl lg:text-6xl font-display tracking-tight">
            Grounded in real execution
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {METRICS.map((metric) => (
            <div
              key={metric.label}
              className="p-8 border border-foreground/15 rounded-xl bg-card space-y-3"
            >
              <div className="text-4xl lg:text-5xl font-display tracking-tight">
                {metric.value}
              </div>
              <div className="text-sm font-mono uppercase tracking-wider text-foreground">
                {metric.label}
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {metric.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
