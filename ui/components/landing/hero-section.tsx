"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { AnimatedSphere } from "./animated-sphere";

const words = ["Tasks.", "Features.", "Challenges.", "Solutions."];

export function HeroSection() {
  const [wordIndex, setWordIndex] = useState(0);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const interval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % words.length);
    }, 2600);
    return () => clearInterval(interval);
  }, []);
  return (
    <section className="relative min-h-[85vh] flex flex-col justify-center overflow-hidden">
      {/* Animated sphere background */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[500px] h-[500px] lg:w-[720px] lg:h-[720px] opacity-35 pointer-events-none">
        <AnimatedSphere />
      </div>

      {/* Subtle grid lines */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-25">
        {[...Array(6)].map((_, i) => (
          <div
            key={`h-${i}`}
            className="absolute h-px bg-foreground/10"
            style={{
              top: `${16.66 * (i + 1)}%`,
              left: 0,
              right: 0,
            }}
          />
        ))}
        {[...Array(8)].map((_, i) => (
          <div
            key={`v-${i}`}
            className="absolute w-px bg-foreground/10"
            style={{
              left: `${12.5 * (i + 1)}%`,
              top: 0,
              bottom: 0,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-6 lg:px-12 py-28 lg:py-36">
        {/* Eyebrow */}
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <span className="px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider border border-foreground/20 rounded-full text-foreground">
            Innodata AI Hackathon · Track 1
          </span>
          <span className="text-sm font-mono text-muted-foreground">
            Real Codebases. Real Features. Benchmark-Ready Tasks.
          </span>
        </div>

        {/* Main headline */}
        <div className="mb-10 max-w-5xl">
          <h1 className="text-[clamp(2.5rem,6.5vw,5.75rem)] font-sans font-medium leading-[1.0] tracking-[-0.045em]">
            From Source Code to Validated{" "}
            <span
              key={wordIndex}
              className="inline-block animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none"
            >
              {words[wordIndex]}
            </span>
          </h1>
        </div>

        {/* Description & CTAs */}
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-20 items-end">
          <p className="text-lg lg:text-xl text-muted-foreground leading-relaxed max-w-xl">
            Quinox is an automated coding task factory that transforms{" "}
            <span className="font-mono text-foreground">colinhacks/zod</span>{" "}
            (v4.6.7) into structured, testable, and Harbor-compatible
            feature-development tasks.
          </p>

          <div className="flex flex-col sm:flex-row items-start gap-4">
            <a href="#validation">
              <Button
                size="lg"
                className="btn-press bg-foreground hover:bg-foreground/90 text-background px-8 h-12 text-base rounded-full group"
              >
                View Validation Evidence
                <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
              </Button>
            </a>
            <a href="#tasks">
              <Button
                size="lg"
                variant="outline"
                className="btn-press h-12 px-8 text-base rounded-full border-foreground/20 hover:bg-foreground/5"
              >
                Explore Tasks
              </Button>
            </a>
          </div>
        </div>
        {/* Stat strip */}
        <div className="mt-16 pt-8 border-t border-foreground/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
          {[
            { value: "8", label: "Validated Tasks" },
            { value: "8 / 8", label: "Oracle = 1.0" },
            { value: "8 / 8", label: "NOP = 0.0" },
            { value: "69", label: "Feature Tests" },
            { value: "0", label: "Zod Deps Added" },
          ].map((stat) => (
            <div key={stat.label} className="space-y-1">
              <div className="text-3xl font-medium tabular-nums tracking-tight">
                {stat.value}
              </div>
              <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
