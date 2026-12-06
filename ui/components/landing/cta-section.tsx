"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { Reveal } from "./reveal";

export function CtaSection() {
  return (
    <section className="relative py-24 lg:py-32 border-t border-foreground/10">
      <Reveal className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="p-10 lg:p-16 border border-foreground/15 rounded-2xl bg-card flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground">
              <span className="w-8 h-px bg-foreground/30" />
              Innodata AI Hackathon · Track 1
            </span>
            <h2 className="text-[clamp(1.875rem,3.5vw,3rem)] font-medium leading-[1.1] tracking-[-0.03em]">
              Inspect the tasks and validation evidence
            </h2>
            <p className="text-base text-muted-foreground leading-relaxed">
              Every task package in Quinox is backed by pinned commits, reference patches,
              Vitest suites, and Harbor 0.25.0 container runs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <a href="#tasks">
              <Button
                size="lg"
                className="btn-press bg-foreground hover:bg-foreground/90 text-background rounded-full px-8 h-12 text-base group"
              >
                Explore Generated Tasks
                <ArrowRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </a>
            <a href="#validation">
              <Button
                variant="outline"
                size="lg"
                className="btn-press rounded-full px-8 h-12 text-base border-foreground/20 hover:bg-foreground/5"
              >
                Validation Matrix
              </Button>
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
