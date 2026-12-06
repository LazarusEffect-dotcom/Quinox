"use client";

import { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import { CLI_COMMANDS } from "@/lib/quinox-data";
import { Reveal } from "./reveal";

export function DevelopersSection() {
  const [selectedId, setSelectedId] = useState(CLI_COMMANDS[0].id);
  const [copied, setCopied] = useState(false);

  const activeCmd =
    CLI_COMMANDS.find((c) => c.id === selectedId) ?? CLI_COMMANDS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCmd.example);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section id="developers" className="relative py-24 lg:py-32 border-t border-foreground/10">
      <Reveal className="max-w-[1400px] mx-auto px-6 lg:px-12">
        <div className="max-w-3xl mb-16">
          <span className="inline-flex items-center gap-3 text-sm font-mono text-muted-foreground mb-4">
            <span className="w-8 h-px bg-foreground/30" />
            Quinox CLI Command Center
          </span>
          <h2 className="text-[clamp(2rem,4vw,3.25rem)] font-medium leading-[1.1] tracking-[-0.03em] mb-6">
            One CLI from inspection to Harbor check
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Select a command to inspect its flags, usage example, and representative output.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Command list */}
          <div className="lg:col-span-4 space-y-2">
            {CLI_COMMANDS.map((cmd) => {
              const isSelected = cmd.id === activeCmd.id;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => setSelectedId(cmd.id)}
                  className={`btn-press w-full text-left px-4 py-3.5 rounded-xl border font-mono text-sm flex items-center justify-between ${
                    isSelected
                      ? "bg-foreground text-background border-foreground"
                      : "bg-card text-foreground border-foreground/15 hover:border-foreground/30"
                  }`}
                >
                  <span>{cmd.command}</span>
                  <Terminal className="w-4 h-4 opacity-60" />
                </button>
              );
            })}
          </div>

          {/* Command detail & terminal panel */}
          <div className="lg:col-span-8 border border-foreground/15 rounded-xl bg-card p-6 lg:p-8 space-y-6">
            <div className="space-y-2">
              <div className="font-mono text-lg font-medium text-foreground">
                {activeCmd.command}
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {activeCmd.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {activeCmd.flags.map((flag) => (
                <span
                  key={flag}
                  className="px-2.5 py-1 text-xs font-mono bg-secondary rounded border border-foreground/10 text-foreground"
                >
                  {flag}
                </span>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-muted-foreground">
                <span>Command Example</span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 text-foreground hover:opacity-70 transition-opacity"
                  aria-label="Copy command"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 rounded-lg bg-secondary border border-foreground/10 font-mono text-xs overflow-x-auto text-foreground">
                $ {activeCmd.example}
              </pre>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                Representative Output
              </div>
              <pre className="p-4 rounded-lg bg-secondary/60 border border-foreground/10 font-mono text-xs overflow-x-auto text-muted-foreground whitespace-pre-wrap">
                {activeCmd.sampleOutput}
              </pre>
            </div>
          </div>
        </div>

        {/* Quickstart */}
        <div className="mt-12 p-6 lg:p-8 border border-foreground/15 rounded-xl bg-card">
          <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-4">
            Local Quickstart (Node.js &gt;= 24, Docker, Harbor 0.25.x)
          </div>
          <pre className="font-mono text-xs overflow-x-auto text-foreground leading-relaxed">
{`npm install && npm run typecheck && npm run build && npm test
npm link
quinox run --repo ../zod-repo --mode curated --out runs/curated-pipeline --check --mutate`}
          </pre>
        </div>
      </Reveal>
    </section>
  );
}
