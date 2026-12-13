"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileCode2,
  GitCommit,
  Loader2,
  Lock,
  Send,
  ShieldAlert,
  Terminal,
  Unlock,
} from "lucide-react";
import {
  PROJECT_META,
  TASKS,
  buildPublishPayload,
  type TaskPackage,
} from "@/lib/quinox-data";
import { CopyButton } from "./copy-button";
import {
  DifficultyBadge,
  MutationBadge,
  OriginBadge,
  VerifiedReadyBadge,
} from "./status-badges";
import { cn } from "@/lib/utils";

type TabId = "spec" | "validation" | "files" | "publish";

interface TaskDetailViewProps {
  task: TaskPackage;
}

export function TaskDetailView({ task }: TaskDetailViewProps) {
  const [activeTab, setActiveTab] = useState<TabId>("spec");
  const [includeSolution, setIncludeSolution] = useState(false);
  const [bearerToken, setBearerToken] = useState("dev-local-quinox-key");
  const [publishState, setPublishState] = useState<
    | { status: "idle" }
    | { status: "submitting" }
    | { status: "success"; httpStatus: number; recordId: string; blindMode: boolean }
    | { status: "error"; httpStatus?: number; message: string }
  >({ status: "idle" });

  const currentIdx = TASKS.findIndex((t) => t.id === task.id);
  const prevTask = currentIdx > 0 ? TASKS[currentIdx - 1] : null;
  const nextTask = currentIdx < TASKS.length - 1 ? TASKS[currentIdx + 1] : null;

  const publishPayload = useMemo(
    () => buildPublishPayload(task, includeSolution),
    [task, includeSolution]
  );
  const payloadJson = useMemo(
    () => JSON.stringify(publishPayload, null, 2),
    [publishPayload]
  );

  const reproCommands = `# 1. Lint Harbor 0.25.0 package
harbor lint tasks/${task.id}

# 2. Baseline (expects reward 0.0) & Oracle (expects reward 1.0)
harbor run -p tasks/${task.id} -a nop -k 1 -o runs/nop -y
harbor run -p tasks/${task.id} -a oracle -k 1 -o runs/oracle -y

# 3. Full Quinox check including semantic mutation control
quinox check --task tasks/${task.id} --repo ../zod-repo --mutate`;

  const handleTestPublish = async () => {
    setPublishState({ status: "submitting" });
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (bearerToken.trim()) {
        headers.Authorization = `Bearer ${bearerToken.trim()}`;
      }

      const res = await fetch("/api/v1/tasks", {
        method: "POST",
        headers,
        body: payloadJson,
      });

      const data = await res.json();
      if (!res.ok) {
        setPublishState({
          status: "error",
          httpStatus: res.status,
          message:
            data.message ||
            (Array.isArray(data.details) ? data.details.join(" ") : "Request failed"),
        });
        return;
      }

      setPublishState({
        status: "success",
        httpStatus: res.status,
        recordId: data.record?.id ?? "created",
        blindMode: Boolean(data.record?.blindMode),
      });
    } catch {
      setPublishState({
        status: "error",
        message: "Network error reaching /api/v1/tasks.",
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 lg:py-14 space-y-8">
      {/* Breadcrumb + Neighbor Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-muted-foreground">
          <Link href="/tasks" className="hover:text-foreground inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tasks</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground font-medium">{task.id}</span>
        </nav>

        <div className="flex items-center gap-2">
          {prevTask ? (
            <Link
              href={`/tasks/${prevTask.id}`}
              className="px-2.5 py-1 rounded-sm border border-border bg-card text-muted-foreground hover:text-foreground hover:border-border-strong"
            >
              ← {prevTask.id}
            </Link>
          ) : null}
          {nextTask ? (
            <Link
              href={`/tasks/${nextTask.id}`}
              className="px-2.5 py-1 rounded-sm border border-border bg-card text-muted-foreground hover:text-foreground hover:border-border-strong"
            >
              {nextTask.id} →
            </Link>
          ) : null}
        </div>
      </div>

      {/* Monograph Header */}
      <div className="rounded-lg border border-border bg-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <VerifiedReadyBadge />
              <OriginBadge type={task.type} family={task.family} />
              <DifficultyBadge difficulty={task.difficulty} />
              <span className="font-mono text-xs text-muted-foreground px-2 py-0.5 rounded-sm bg-secondary border border-border">
                {task.surface}
              </span>
            </div>

            <h1 className="text-[clamp(1.75rem,3.6vw,2.65rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground">
              {task.title}
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              {task.summary}
            </p>
          </div>

          <div className="flex flex-col gap-2 shrink-0">
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-border bg-secondary/60 font-mono text-xs">
              <GitCommit className="w-3.5 h-3.5 text-muted-foreground" aria-hidden="true" />
              <span title={task.baseCommit}>{task.baseCommit.slice(0, 12)}</span>
              <CopyButton
                value={task.baseCommit}
                label="SHA"
                ariaLabel="Copy full base commit SHA"
                variant="subtle"
                className="px-1.5 py-0.5 text-[11px]"
              />
            </div>
            <div className="text-[11px] font-mono text-subtle-foreground lg:text-right">
              harbor lint: {task.harborLintErrors} errors · Harbor {PROJECT_META.harborVersion}
            </div>
          </div>
        </div>

        {/* 4-Column Verified Evidence Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6 border-t border-border">
          <div className="rounded-md bg-secondary/50 border border-border p-3.5">
            <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
              Baseline (nop)
            </div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums">
              {task.nopReward.toFixed(1)}
            </div>
            <div className="text-xs font-mono text-muted-foreground mt-0.5 tabular-nums">
              0/{task.featureTotal} feat · {task.durations.nop}
            </div>
          </div>

          <div className="rounded-md bg-verified-bg/60 border border-verified-border p-3.5">
            <div className="font-mono text-[11px] uppercase tracking-wider text-verified">
              Reference (oracle)
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-verified tabular-nums">
              {task.oracleReward.toFixed(1)}
            </div>
            <div className="text-xs font-mono text-verified/80 mt-0.5 tabular-nums">
              {task.featurePassed}/{task.featureTotal} feat · {task.durations.oracle}
            </div>
          </div>

          <div className="rounded-md bg-secondary/50 border border-border p-3.5">
            <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
              Semantic Mutation
            </div>
            <div className="mt-1.5">
              <MutationBadge
                reward={task.mutationReward}
                strength={task.mutationStrength}
              />
            </div>
            <div className="text-xs font-mono text-muted-foreground mt-1 tabular-nums">
              {task.mutationFeaturePassed}/{task.featureTotal} feat · {task.durations.mutation}
            </div>
          </div>

          <div className="rounded-md bg-secondary/50 border border-border p-3.5">
            <div className="font-mono text-[11px] uppercase tracking-wider text-subtle-foreground">
              Regression Suite
            </div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums">
              {task.regressionPassed}/{task.regressionTotal}
            </div>
            <div className="text-xs font-mono text-muted-foreground mt-0.5">
              100% green across all 3 passes
            </div>
          </div>
        </div>
      </div>

      {/* Tabbed Specification Monograph */}
      <div className="space-y-6">
        <div
          role="tablist"
          aria-label="Task specification sections"
          className="flex flex-wrap gap-1 border-b border-border"
        >
          {(
            [
              { id: "spec", label: "Specification" },
              { id: "validation", label: "Validation Evidence" },
              { id: "files", label: `Files & Commands (${task.changedFiles.length})` },
              { id: "publish", label: "Publish Payload (API)" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer",
                  active
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: Specification */}
        {activeTab === "spec" ? (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-lg border border-border bg-card p-6 space-y-4">
                <h2 className="text-base font-semibold text-foreground">
                  Requirements
                </h2>
                <ol className="space-y-3">
                  {task.requirements.map((req, idx) => (
                    <li key={req} className="flex items-start gap-3 text-sm">
                      <span className="font-mono text-xs text-subtle-foreground bg-secondary border border-border rounded-sm w-6 h-6 flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="text-foreground/90 leading-relaxed">
                        {req}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-lg border border-border bg-card p-6 space-y-4">
                <h2 className="text-base font-semibold text-foreground">
                  Acceptance Criteria
                </h2>
                <ul className="space-y-2.5">
                  {task.acceptanceCriteria.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-foreground/90 leading-relaxed"
                    >
                      <CheckCircle2
                        className="w-4 h-4 text-verified shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-lg border border-border bg-card p-6 space-y-3">
                <h2 className="text-base font-semibold text-foreground">
                  Edge Cases Covered
                </h2>
                <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                  {task.edgeCases.map((edge) => (
                    <li key={edge}>{edge}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-border bg-card p-6 space-y-3">
                <h2 className="text-base font-semibold text-foreground">
                  Explicit Non-Goals
                </h2>
                <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                  {task.nonGoals.map((ng) => (
                    <li key={ng}>{ng}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : null}

        {/* TAB 2: Validation Evidence */}
        {activeTab === "validation" ? (
          <div className="space-y-6">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="rounded-lg border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="uppercase text-subtle-foreground">
                    Pass 1 · nop
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-secondary font-semibold tabular-nums">
                    reward: 0.0
                  </span>
                </div>
                <dl className="space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Regressions</dt>
                    <dd className="text-foreground tabular-nums">
                      {task.regressionPassed}/{task.regressionTotal} passed
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Feature tests</dt>
                    <dd className="text-destructive tabular-nums">
                      0/{task.featureTotal} passed
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Container time</dt>
                    <dd className="text-foreground tabular-nums">
                      {task.durations.nop}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-lg border border-verified-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="uppercase text-verified">
                    Pass 2 · oracle
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-verified-bg text-verified font-semibold tabular-nums">
                    reward: 1.0
                  </span>
                </div>
                <dl className="space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Regressions</dt>
                    <dd className="text-verified tabular-nums">
                      {task.regressionPassed}/{task.regressionTotal} passed
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Feature tests</dt>
                    <dd className="text-verified tabular-nums">
                      {task.featurePassed}/{task.featureTotal} passed
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Container time</dt>
                    <dd className="text-foreground tabular-nums">
                      {task.durations.oracle}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-lg border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="uppercase text-subtle-foreground">
                    Pass 3 · mutation
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-caution-bg text-caution font-semibold tabular-nums">
                    reward: {task.mutationReward}
                  </span>
                </div>
                <dl className="space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Regressions</dt>
                    <dd className="text-foreground tabular-nums">
                      {task.regressionPassed}/{task.regressionTotal} passed
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Feature tests</dt>
                    <dd className="text-caution tabular-nums">
                      {task.mutationFeaturePassed}/{task.featureTotal} passed
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Container time</dt>
                    <dd className="text-foreground tabular-nums">
                      {task.durations.mutation}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <ShieldAlert className="w-4 h-4 text-caution" aria-hidden="true" />
                <span>Injected Semantic Mutation Control</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {task.mutationNote}
              </p>
              <p className="text-xs font-mono text-subtle-foreground">
                Validated timestamp: {task.validatedAt} · Compiled cleanly under
                Zod strict TypeScript (`noUnusedLocals`, `noUnusedParameters`)
              </p>
            </div>
          </div>
        ) : null}

        {/* TAB 3: Files & Commands */}
        {activeTab === "files" ? (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 space-y-6">
              <div className="rounded-lg border border-border bg-card p-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Reference Patch Files (Patch Hygiene Verified)
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Zero changes to v3, lockfiles, or package manifests.
                  </p>
                </div>
                <ul className="space-y-2">
                  {task.changedFiles.map((file) => (
                    <li
                      key={file}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-secondary/60 border border-border font-mono text-xs"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0 truncate">
                        <FileCode2
                          className="w-3.5 h-3.5 text-muted-foreground shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">{file}</span>
                      </span>
                      <span className="text-[10px] text-verified uppercase shrink-0">
                        modified
                      </span>
                    </li>
                  ))}
                  <li className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-verified-bg/50 border border-verified-border font-mono text-xs">
                    <span className="inline-flex items-center gap-2 min-w-0 truncate">
                      <FileCode2
                        className="w-3.5 h-3.5 text-verified shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{task.featureTestFile}</span>
                    </span>
                    <span className="text-[10px] text-verified uppercase shrink-0">
                      fail_to_pass
                    </span>
                  </li>
                </ul>
              </div>

              <div className="rounded-lg border border-border bg-card p-6 space-y-3">
                <h2 className="text-base font-semibold text-foreground">
                  Harbor Package Artifacts
                </h2>
                <div className="flex flex-wrap gap-2">
                  {task.artifacts.map((artifact) => (
                    <span
                      key={artifact}
                      className="px-2.5 py-1 rounded-sm bg-secondary border border-border font-mono text-xs text-foreground"
                    >
                      {artifact}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-lg border border-terminal-border bg-terminal-bg text-terminal-fg overflow-hidden">
                <div className="px-4 py-3 border-b border-terminal-border bg-terminal-surface flex items-center justify-between">
                  <div className="inline-flex items-center gap-2 font-mono text-xs text-terminal-muted">
                    <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reproduce locally in Docker</span>
                  </div>
                  <CopyButton
                    value={reproCommands}
                    variant="terminal"
                    ariaLabel="Copy reproduction commands"
                    className="py-1 px-2 text-[11px]"
                  />
                </div>
                <pre className="p-4 sm:p-5 font-mono text-xs leading-[1.7] overflow-x-auto text-terminal-fg">
                  {reproCommands}
                </pre>
              </div>
            </div>
          </div>
        ) : null}

        {/* TAB 4: Publish Payload & Live Local API Test */}
        {activeTab === "publish" ? (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 rounded-lg border border-border bg-card p-6 space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-foreground">
                  Test Local `POST /api/v1/tasks` Upload
                </h2>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Matches <code className="font-mono text-foreground">quinox publish</code>{" "}
                  from <code className="font-mono text-foreground">docs/WEBSITE_INTEGRATION.md</code>.
                  Submits directly to this Next.js server&apos;s in-memory dev receiver.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 rounded-md border border-border bg-secondary/50 p-3.5">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      {includeSolution ? (
                        <Unlock className="w-3.5 h-3.5 text-caution" aria-hidden="true" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-verified" aria-hidden="true" />
                      )}
                      <span>
                        {includeSolution
                          ? "Full Mode (--include-solution)"
                          : "Blind Mode (Default)"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {includeSolution
                        ? "Includes reference patch in payload (only for internal archival)."
                        : "Withholds solution/reference.patch to protect blind evaluations."}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={includeSolution}
                    onClick={() => setIncludeSolution((prev) => !prev)}
                    className={cn(
                      "px-2.5 py-1 rounded-sm border font-mono text-[11px] shrink-0 cursor-pointer",
                      includeSolution
                        ? "bg-caution-bg border-caution-border text-caution"
                        : "bg-card border-border text-foreground"
                    )}
                  >
                    {includeSolution ? "Disable" : "Include patch"}
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="task-detail-bearer"
                    className="block text-xs font-mono text-foreground"
                  >
                    Bearer Token (`QUINOX_API_KEY`)
                  </label>
                  <input
                    id="task-detail-bearer"
                    type="text"
                    value={bearerToken}
                    onChange={(e) => setBearerToken(e.target.value)}
                    placeholder="Leave empty to verify 401 Unauthorized"
                    className="w-full h-9 px-3 rounded-md border border-input bg-background font-mono text-xs text-foreground"
                  />
                  <p className="text-[11px] text-subtle-foreground">
                    Clear this field to verify the endpoint enforces Bearer authentication (HTTP 401).
                  </p>
                </div>

                <button
                  type="button"
                  disabled={publishState.status === "submitting"}
                  onClick={handleTestPublish}
                  className="control-press w-full inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md bg-foreground text-background text-sm font-medium hover:bg-foreground/90 disabled:opacity-60 cursor-pointer"
                >
                  {publishState.status === "submitting" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Posting payload…</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span>POST to /api/v1/tasks</span>
                    </>
                  )}
                </button>

                {publishState.status === "success" ? (
                  <div
                    role="status"
                    className="rounded-md border border-verified-border bg-verified-bg p-3.5 text-xs text-verified space-y-1.5"
                  >
                    <div className="font-mono font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>HTTP {publishState.httpStatus} Created · {publishState.recordId}</span>
                    </div>
                    <p>
                      Stored in local dev session ({publishState.blindMode ? "blind mode verified" : "solution patch included"}).{" "}
                      <Link href="/cli#api-receiver" className="underline font-medium">
                        View receiver feed →
                      </Link>
                    </p>
                  </div>
                ) : null}

                {publishState.status === "error" ? (
                  <div
                    role="alert"
                    className="rounded-md border border-alert-border bg-alert-bg p-3.5 text-xs text-destructive space-y-1"
                  >
                    <div className="font-mono font-semibold flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {publishState.httpStatus
                          ? `HTTP ${publishState.httpStatus} Rejected`
                          : "Upload failed"}
                      </span>
                    </div>
                    <p>{publishState.message}</p>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-lg border border-terminal-border bg-terminal-bg text-terminal-fg overflow-hidden">
              <div className="px-4 py-3 border-b border-terminal-border bg-terminal-surface flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-terminal-muted">
                  quinox.task.v1 JSON payload ({includeSolution ? "full" : "blind"})
                </span>
                <CopyButton
                  value={payloadJson}
                  variant="terminal"
                  ariaLabel="Copy quinox.task.v1 JSON payload"
                  className="py-1 px-2 text-[11px]"
                />
              </div>
              <pre className="p-4 sm:p-5 font-mono text-[11.5px] leading-[1.6] overflow-x-auto max-h-[480px] text-terminal-fg/90">
                {payloadJson}
              </pre>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
