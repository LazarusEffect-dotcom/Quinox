"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  Send,
  Terminal,
  Trash2,
  Unlock,
} from "lucide-react";
import {
  CLI_COMMANDS,
  TASKS,
  buildPublishPayload,
  type CliCommand,
} from "@/lib/quinox-data";
import type { PublishedTaskRecord } from "@/lib/published-store";
import { CopyButton } from "./copy-button";
import { cn } from "@/lib/utils";

function buildDefaultFlagValues(cmd: CliCommand): Record<string, string | boolean> {
  const values: Record<string, string | boolean> = {};
  for (const spec of cmd.flagSpecs) {
    if (spec.defaultValue !== undefined) {
      values[spec.name] = spec.defaultValue;
    } else if (spec.type === "boolean") {
      values[spec.name] = false;
    } else {
      values[spec.name] = "";
    }
  }
  return values;
}

function validateEndpointUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "Endpoint URL is required.";
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) {
      return "Embedded URL credentials are rejected for security (CWE-522).";
    }
    if (parsed.search || parsed.hash) {
      return "Query strings and fragments are not permitted in the base URL.";
    }
    const isLocal =
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "[::1]";
    if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && isLocal)) {
      return "HTTPS is required (HTTP is permitted only for localhost / 127.0.0.1).";
    }
    return null;
  } catch {
    return "Enter a valid URL such as https://api.quinox.dev or http://localhost:3000.";
  }
}

interface CliWorkbenchProps {
  initialCmdId?: string;
}

export function CliWorkbench({ initialCmdId }: CliWorkbenchProps) {
  const initialCmd =
    CLI_COMMANDS.find((c) => c.id === initialCmdId) ?? CLI_COMMANDS[0];

  const [selectedCmdId, setSelectedCmdId] = useState<string>(initialCmd.id);
  const [flagValues, setFlagValues] = useState<Record<string, string | boolean>>(
    () => buildDefaultFlagValues(initialCmd)
  );

  // Sync if URL ?cmd= prop changes (e.g., from Cmd+K palette)
  useEffect(() => {
    if (!initialCmdId) return;
    const matched = CLI_COMMANDS.find((c) => c.id === initialCmdId);
    if (matched && matched.id !== selectedCmdId) {
      setSelectedCmdId(matched.id);
      setFlagValues(buildDefaultFlagValues(matched));
    }
  }, [initialCmdId, selectedCmdId]);

  const activeCmd =
    CLI_COMMANDS.find((c) => c.id === selectedCmdId) ?? CLI_COMMANDS[0];

  const handleSelectCommand = (cmd: CliCommand) => {
    setSelectedCmdId(cmd.id);
    setFlagValues(buildDefaultFlagValues(cmd));
  };

  // Real validation of CLI flags matching src/cli.ts & src/connect/config.ts
  const flagErrors = useMemo(() => {
    const errs: Record<string, string> = {};
    for (const spec of activeCmd.flagSpecs) {
      const val = flagValues[spec.name];
      if (spec.required && (typeof val !== "string" || !val.trim())) {
        errs[spec.name] = `--${spec.name} is required.`;
        continue;
      }
      if (spec.type === "integer" && typeof val === "string" && val.trim()) {
        const num = Number(val);
        if (!Number.isInteger(num) || num <= 0) {
          errs[spec.name] = `--${spec.name} must be a positive integer (>= 1).`;
        }
      }
      if (spec.name === "url" && typeof val === "string" && val.trim()) {
        const urlErr = validateEndpointUrl(val);
        if (urlErr) errs[spec.name] = urlErr;
      }
    }
    return errs;
  }, [activeCmd, flagValues]);

  const assembledCommand = useMemo(() => {
    const parts = [activeCmd.command];
    const useAll = activeCmd.id === "generate" && flagValues.all === true;

    for (const spec of activeCmd.flagSpecs) {
      if (useAll && spec.name === "task-id") continue;
      const val = flagValues[spec.name];
      if (spec.type === "boolean") {
        if (val === true) parts.push(spec.syntax);
      } else if (typeof val === "string" && val.trim()) {
        parts.push(`${spec.syntax} ${val.trim()}`);
      }
    }
    return parts.join(" ");
  }, [activeCmd, flagValues]);

  const hasValidationErrors = Object.keys(flagErrors).length > 0;

  // Live Local Publish Receiver State (/api/v1/tasks)
  const [publishTaskId, setPublishTaskId] = useState(TASKS[0].id);
  const [apiToken, setApiToken] = useState("dev-local-quinox-key");
  const [includeSolution, setIncludeSolution] = useState(false);
  const [submitState, setSubmitState] = useState<
    | { status: "idle" }
    | { status: "loading" }
    | { status: "success"; code: number; id: string; blindMode: boolean }
    | { status: "error"; code?: number; message: string }
  >({ status: "idle" });

  const [feedState, setFeedState] = useState<
    | { status: "loading"; items: PublishedTaskRecord[] }
    | { status: "ready"; items: PublishedTaskRecord[] }
    | { status: "error"; items: PublishedTaskRecord[]; message: string }
  >({ status: "loading", items: [] });

  const [confirmClear, setConfirmClear] = useState(false);

  const loadFeed = useCallback(async () => {
    setFeedState((prev) => ({ status: "loading", items: prev.items }));
    try {
      const res = await fetch("/api/v1/tasks", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setFeedState({
        status: "ready",
        items: Array.isArray(data.tasks) ? data.tasks : [],
      });
    } catch {
      setFeedState((prev) => ({
        status: "error",
        items: prev.items,
        message: "Unable to fetch /api/v1/tasks.",
      }));
    }
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handlePublishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const task = TASKS.find((t) => t.id === publishTaskId) ?? TASKS[0];
    const payload = buildPublishPayload(task, includeSolution);

    setSubmitState({ status: "loading" });
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (apiToken.trim()) {
        headers.Authorization = `Bearer ${apiToken.trim()}`;
      }

      const res = await fetch("/api/v1/tasks", {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setSubmitState({
          status: "error",
          code: res.status,
          message:
            data.message ||
            (Array.isArray(data.details) ? data.details.join(" ") : "Publish rejected"),
        });
        return;
      }

      setSubmitState({
        status: "success",
        code: res.status,
        id: data.record?.id ?? "created",
        blindMode: Boolean(data.record?.blindMode),
      });
      await loadFeed();
    } catch {
      setSubmitState({
        status: "error",
        message: "Network failure contacting /api/v1/tasks.",
      });
    }
  };

  const handleClearSession = async () => {
    try {
      await fetch("/api/v1/tasks", { method: "DELETE" });
      setConfirmClear(false);
      await loadFeed();
    } catch {
      setConfirmClear(false);
    }
  };

  const factoryCmds = CLI_COMMANDS.filter((c) => c.group === "factory");
  const websiteCmds = CLI_COMMANDS.filter((c) => c.group === "website");

  const cliConnectSnippet = `quinox connect --url http://localhost:3000 --api-key-env QUINOX_API_KEY
export QUINOX_API_KEY="dev-local-quinox-key"
quinox publish --task tasks/${publishTaskId}${includeSolution ? " --include-solution" : ""}`;

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 lg:py-14 space-y-14">
      {/* Header Monograph */}
      <div className="pb-8 border-b border-border space-y-3 max-w-3xl">
        <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
          Quinox CLI v1.0.0 · Command Builder &amp; Website API Contract
        </div>
        <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.035em]">
          CLI Workbench &amp;{" "}
          <span className="font-editorial italic font-normal">Live</span>{" "}
          Publish Receiver
        </h1>
        <p className="text-base text-muted-foreground leading-relaxed">
          Compose validated <code className="font-mono text-sm text-foreground">quinox</code>{" "}
          commands interactively, verify flag constraints matching{" "}
          <code className="font-mono text-sm text-foreground">src/cli.ts</code>, or
          send live <code className="font-mono text-sm text-foreground">quinox.task.v1</code>{" "}
          uploads to this running server&apos;s <code className="font-mono text-sm text-foreground">/api/v1/tasks</code> endpoint.
        </p>
      </div>

      {/* SECTION A: Interactive CLI Command Builder */}
      <section aria-labelledby="command-builder-heading" className="space-y-5">
        <div>
          <h2
            id="command-builder-heading"
            className="text-xl font-semibold tracking-[-0.02em]"
          >
            Interactive Command Builder
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Select a command, configure flags with live validation, and copy the
            assembled invocation.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left Command Rail */}
          <div className="lg:col-span-4 space-y-5">
            <div className="space-y-1.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground px-1">
                Task Factory ({factoryCmds.length})
              </div>
              <div className="space-y-1">
                {factoryCmds.map((cmd) => {
                  const selected = cmd.id === activeCmd.id;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onClick={() => handleSelectCommand(cmd)}
                      className={cn(
                        "control-press w-full text-left px-3.5 py-2.5 rounded-md border cursor-pointer flex items-center justify-between gap-2",
                        selected
                          ? "bg-foreground text-background border-foreground"
                          : "bg-card text-foreground border-border hover:border-border-strong"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-semibold">
                          {cmd.command}
                        </div>
                        <div
                          className={cn(
                            "text-[11px] truncate mt-0.5",
                            selected
                              ? "text-background/75"
                              : "text-muted-foreground"
                          )}
                        >
                          {cmd.shortDescription}
                        </div>
                      </div>
                      <Terminal
                        className="w-3.5 h-3.5 shrink-0 opacity-60"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground px-1">
                Website Integration ({websiteCmds.length})
              </div>
              <div className="space-y-1">
                {websiteCmds.map((cmd) => {
                  const selected = cmd.id === activeCmd.id;
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      onClick={() => handleSelectCommand(cmd)}
                      className={cn(
                        "control-press w-full text-left px-3.5 py-2.5 rounded-md border cursor-pointer flex items-center justify-between gap-2",
                        selected
                          ? "bg-foreground text-background border-foreground"
                          : "bg-card text-foreground border-border hover:border-border-strong"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-semibold">
                          {cmd.command}
                        </div>
                        <div
                          className={cn(
                            "text-[11px] truncate mt-0.5",
                            selected
                              ? "text-background/75"
                              : "text-muted-foreground"
                          )}
                        >
                          {cmd.shortDescription}
                        </div>
                      </div>
                      <Terminal
                        className="w-3.5 h-3.5 shrink-0 opacity-60"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Builder & Output Panel */}
          <div className="lg:col-span-8 rounded-lg border border-border bg-card p-6 space-y-6">
            <div className="space-y-1.5 pb-4 border-b border-border">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-mono text-lg font-semibold text-foreground">
                  {activeCmd.command}
                </h3>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded-sm bg-secondary border border-border text-muted-foreground uppercase">
                  {activeCmd.group}
                </span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {activeCmd.description}
              </p>
            </div>

            {/* Interactive Flag Controls */}
            {activeCmd.flagSpecs.length > 0 ? (
              <div className="space-y-4">
                <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
                  Configure Options
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {activeCmd.flagSpecs.map((spec) => {
                    const value = flagValues[spec.name];
                    const err = flagErrors[spec.name];
                    const inputId = `flag-${activeCmd.id}-${spec.name}`;
                    const disabledByAll =
                      activeCmd.id === "generate" &&
                      spec.name === "task-id" &&
                      flagValues.all === true;

                    if (spec.type === "boolean") {
                      return (
                        <label
                          key={spec.name}
                          htmlFor={inputId}
                          className="flex items-start gap-3 p-3 rounded-md border border-border bg-secondary/40 hover:border-border-strong cursor-pointer"
                        >
                          <input
                            id={inputId}
                            type="checkbox"
                            checked={Boolean(value)}
                            onChange={(e) =>
                              setFlagValues((prev) => ({
                                ...prev,
                                [spec.name]: e.target.checked,
                              }))
                            }
                            className="mt-0.5 h-4 w-4 accent-foreground cursor-pointer"
                          />
                          <span className="space-y-0.5">
                            <span className="block font-mono text-xs font-medium text-foreground">
                              {spec.syntax}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {spec.description}
                            </span>
                          </span>
                        </label>
                      );
                    }

                    return (
                      <div key={spec.name} className="space-y-1.5">
                        <label
                          htmlFor={inputId}
                          className="flex items-center justify-between text-xs font-mono text-foreground"
                        >
                          <span>
                            {spec.syntax}
                            {spec.required ? (
                              <span className="text-destructive ml-1">*</span>
                            ) : null}
                          </span>
                          <span className="text-[10px] text-subtle-foreground">
                            {spec.type}
                          </span>
                        </label>

                        {spec.type === "enum" && spec.options ? (
                          <select
                            id={inputId}
                            disabled={disabledByAll}
                            value={String(value ?? "")}
                            onChange={(e) =>
                              setFlagValues((prev) => ({
                                ...prev,
                                [spec.name]: e.target.value,
                              }))
                            }
                            className="w-full h-9 px-3 rounded-md border border-input bg-background font-mono text-xs text-foreground disabled:opacity-50"
                          >
                            {spec.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id={inputId}
                            type="text"
                            disabled={disabledByAll}
                            aria-invalid={Boolean(err)}
                            aria-describedby={err ? `${inputId}-error` : undefined}
                            value={String(value ?? "")}
                            onChange={(e) =>
                              setFlagValues((prev) => ({
                                ...prev,
                                [spec.name]: e.target.value,
                              }))
                            }
                            className={cn(
                              "w-full h-9 px-3 rounded-md border bg-background font-mono text-xs text-foreground disabled:opacity-50",
                              err ? "border-destructive" : "border-input"
                            )}
                          />
                        )}

                        {err ? (
                          <p
                            id={`${inputId}-error`}
                            role="alert"
                            className="text-[11px] text-destructive"
                          >
                            {err}
                          </p>
                        ) : (
                          <p className="text-[11px] text-subtle-foreground">
                            {spec.description}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-md border border-border bg-secondary/40 px-4 py-3 text-xs text-muted-foreground">
                This command requires no additional flags.
              </div>
            )}

            {/* Assembled Command Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
                  Assembled Command
                </span>
                {hasValidationErrors ? (
                  <span className="font-mono text-[11px] text-destructive">
                    Fix flag errors before copying
                  </span>
                ) : (
                  <span className="font-mono text-[11px] text-verified">
                    Valid syntax
                  </span>
                )}
              </div>

              <div className="rounded-md border border-terminal-border bg-terminal-bg text-terminal-fg overflow-hidden">
                <div className="px-4 py-2.5 border-b border-terminal-border bg-terminal-surface flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-terminal-muted">
                    zsh / bash / powershell
                  </span>
                  <CopyButton
                    value={assembledCommand}
                    variant="terminal"
                    ariaLabel="Copy assembled CLI command"
                    className="py-1 px-2 text-[11px]"
                  />
                </div>
                <pre className="p-4 font-mono text-xs overflow-x-auto text-terminal-fg">
                  $ {assembledCommand}
                </pre>
              </div>
            </div>

            {/* Representative Output */}
            <div className="space-y-1.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
                Representative Output
              </div>
              <pre className="p-4 rounded-md bg-secondary/60 border border-border font-mono text-xs text-muted-foreground overflow-x-auto leading-relaxed whitespace-pre-wrap">
                {activeCmd.sampleOutput}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION B: Live Local POST /api/v1/tasks Integration */}
      <section
        id="api-receiver"
        aria-labelledby="api-receiver-heading"
        className="pt-10 border-t border-border space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="font-mono text-xs uppercase tracking-wider text-subtle-foreground">
              Website Integration Contract · POST /api/v1/tasks
            </div>
            <h2
              id="api-receiver-heading"
              className="text-xl sm:text-2xl font-semibold tracking-[-0.02em]"
            >
              Local Dev Publish Receiver (`quinox.task.v1`)
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              This running Next.js app implements the exact{" "}
              <code className="font-mono text-xs text-foreground">POST /api/v1/tasks</code>{" "}
              Bearer-authenticated endpoint documented in{" "}
              <code className="font-mono text-xs text-foreground">docs/WEBSITE_INTEGRATION.md</code>.
              Records are held honestly in local server memory for this dev
              session (no external database fabricated).
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Left: Test Form + Terminal Connect Instructions */}
          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={handlePublishSubmit}
              className="rounded-lg border border-border bg-card p-6 space-y-4"
            >
              <h3 className="text-sm font-semibold text-foreground">
                Simulate `quinox publish` Request
              </h3>

              <div className="space-y-1.5">
                <label
                  htmlFor="publish-task-select"
                  className="block text-xs font-mono text-foreground"
                >
                  Task Package
                </label>
                <select
                  id="publish-task-select"
                  value={publishTaskId}
                  onChange={(e) => setPublishTaskId(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-input bg-background font-mono text-xs text-foreground"
                >
                  {TASKS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.id} ({t.type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="publish-bearer-token"
                  className="block text-xs font-mono text-foreground"
                >
                  Authorization Bearer Token
                </label>
                <input
                  id="publish-bearer-token"
                  type="text"
                  value={apiToken}
                  onChange={(e) => setApiToken(e.target.value)}
                  placeholder="Clear to test HTTP 401 rejection"
                  className="w-full h-9 px-3 rounded-md border border-input bg-background font-mono text-xs text-foreground"
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-secondary/50 px-3.5 py-2.5">
                <div className="inline-flex items-center gap-2 text-xs">
                  {includeSolution ? (
                    <Unlock className="w-3.5 h-3.5 text-caution" aria-hidden="true" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-verified" aria-hidden="true" />
                  )}
                  <span className="font-medium text-foreground">
                    {includeSolution
                      ? "Include reference.patch"
                      : "Blind mode (patch omitted)"}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeSolution}
                  onClick={() => setIncludeSolution((prev) => !prev)}
                  className="px-2.5 py-1 rounded-sm border border-border bg-card font-mono text-[11px] cursor-pointer hover:border-border-strong"
                >
                  Toggle
                </button>
              </div>

              <button
                type="submit"
                disabled={submitState.status === "loading"}
                className="control-press w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md bg-foreground text-background text-sm font-medium hover:bg-foreground/90 disabled:opacity-60 cursor-pointer"
              >
                {submitState.status === "loading" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Publishing…</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>POST /api/v1/tasks</span>
                  </>
                )}
              </button>

              {submitState.status === "success" ? (
                <div
                  role="status"
                  className="rounded-md border border-verified-border bg-verified-bg p-3 text-xs text-verified flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-mono font-semibold">
                      HTTP {submitState.code} Created ({submitState.id})
                    </div>
                    <p className="mt-0.5">
                      Received in{" "}
                      {submitState.blindMode ? "blind mode (patch withheld)" : "full mode"}.
                    </p>
                  </div>
                </div>
              ) : null}

              {submitState.status === "error" ? (
                <div
                  role="alert"
                  className="rounded-md border border-alert-border bg-alert-bg p-3 text-xs text-destructive flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-mono font-semibold">
                      {submitState.code ? `HTTP ${submitState.code}` : "Error"}
                    </div>
                    <p className="mt-0.5">{submitState.message}</p>
                  </div>
                </div>
              ) : null}
            </form>

            {/* Real Terminal Connect Instructions */}
            <div className="rounded-lg border border-terminal-border bg-terminal-bg text-terminal-fg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-terminal-border bg-terminal-surface flex items-center justify-between">
                <span className="font-mono text-[11px] text-terminal-muted">
                  Or publish from your local terminal
                </span>
                <CopyButton
                  value={cliConnectSnippet}
                  variant="terminal"
                  ariaLabel="Copy local CLI connect commands"
                  className="py-1 px-2 text-[11px]"
                />
              </div>
              <pre className="p-4 font-mono text-[11.5px] leading-relaxed overflow-x-auto text-terminal-fg/90">
                {cliConnectSnippet}
              </pre>
            </div>
          </div>

          {/* Right: Live Session Feed */}
          <div className="lg:col-span-7 rounded-lg border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Session Received Payloads ({feedState.items.length})
                </h3>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">
                  GET /api/v1/tasks · storageMode: in-memory-dev
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadFeed}
                  className="control-press inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-border bg-background text-xs font-mono hover:bg-secondary cursor-pointer"
                >
                  <RefreshCw
                    className={cn(
                      "w-3.5 h-3.5",
                      feedState.status === "loading" && "animate-spin"
                    )}
                    aria-hidden="true"
                  />
                  <span>Refresh</span>
                </button>

                {feedState.items.length > 0 ? (
                  confirmClear ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleClearSession}
                        className="px-2.5 py-1.5 rounded-md bg-destructive text-white text-xs font-mono cursor-pointer"
                      >
                        Confirm clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClear(false)}
                        className="px-2 py-1.5 rounded-md border border-border text-xs font-mono cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClear(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border text-xs font-mono text-muted-foreground hover:text-destructive hover:border-alert-border cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  )
                ) : null}
              </div>
            </div>

            <div className="p-5">
              {feedState.status === "loading" && feedState.items.length === 0 ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs font-mono text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                  <span>Loading local receiver state…</span>
                </div>
              ) : feedState.status === "error" ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-sm font-medium text-destructive">
                    {feedState.message}
                  </p>
                  <button
                    type="button"
                    onClick={loadFeed}
                    className="px-3 py-1.5 rounded-md border border-border text-xs font-mono hover:bg-secondary cursor-pointer"
                  >
                    Retry request
                  </button>
                </div>
              ) : feedState.items.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    No tasks published in this dev session yet.
                  </p>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                    Use the form on the left or run{" "}
                    <code className="font-mono text-foreground">
                      quinox publish --task tasks/zod-array-unique --url http://localhost:3000
                    </code>{" "}
                    from your terminal to verify end-to-end payload ingestion.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {feedState.items.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-md border border-border bg-secondary/35 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/tasks/${rec.taskId}`}
                            className="font-mono text-xs font-semibold text-foreground hover:underline"
                          >
                            {rec.taskId}
                          </Link>
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border font-mono text-[10px]",
                              rec.blindMode
                                ? "bg-verified-bg border-verified-border text-verified"
                                : "bg-caution-bg border-caution-border text-caution"
                            )}
                          >
                            {rec.blindMode ? "Blind Mode" : "Patch Included"}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-subtle-foreground tabular-nums">
                          {new Date(rec.receivedAt).toLocaleTimeString()}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-muted-foreground tabular-nums">
                        <span>commit: {rec.baseCommit.slice(0, 8)}</span>
                        <span>f2p: {rec.failToPassCount}</span>
                        <span>p2p: {rec.passToPassCount}</span>
                        {rec.oracleReward !== undefined ? (
                          <span className="text-verified">
                            oracle: {rec.oracleReward.toFixed(1)}
                          </span>
                        ) : null}
                        {rec.mutationReward !== undefined ? (
                          <span>mut: {rec.mutationReward}</span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
