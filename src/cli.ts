#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectWebsite, disconnectWebsite, getConnectionStatus } from "./connect/config.js";
import { publishTaskToWebsite } from "./connect/publish.js";
import { discoverDynamicBlueprints } from "./dynamic/synthesizer.js";
import {
  generateAllHarborTasks,
  generateDynamicHarborTasks,
  generateHarborTask,
} from "./harbor/generator.js";
import { parseMetadataBaseCommit, validateHarborTaskSpec } from "./harbor/validator.js";
import { inspectRepository } from "./inspect/repository.js";
import { planCandidates } from "./planning/candidates.js";
import { cleanupWorktrees, prepareWorktrees } from "./reference/worktree.js";
import type { TaskValidationReport } from "./types.js";
import { readUtf8, writeJsonFile } from "./utils/fs.js";
import { runGitSync } from "./utils/runner.js";
import { checkHarborTask } from "./validation/checker.js";

export const QUINOX_VERSION = "1.0.0";

export interface ParsedArgs {
  command: string;
  flags: Record<string, string | boolean>;
}

export function parseCliArgs(argv: string[]): ParsedArgs {
  const [command = "help", ...rest] = argv;
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < rest.length; i++) {
    const token = rest[i]!;
    if (!token.startsWith("--")) {
      throw new Error(`Unexpected positional argument: "${token}"`);
    }
    const key = token.slice(2);
    const next = rest[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      flags[key] = next;
      i++;
    } else {
      flags[key] = true;
    }
  }
  return { command, flags };
}

function requireStringFlag(flags: Record<string, string | boolean>, name: string): string {
  const val = flags[name];
  if (typeof val !== "string" || !val.trim()) {
    throw new Error(`Missing required flag --${name}`);
  }
  return val;
}

function optionalStringFlag(flags: Record<string, string | boolean>, name: string): string | undefined {
  const val = flags[name];
  return typeof val === "string" && val.trim() ? val : undefined;
}

export function optionalPositiveIntFlag(flags: Record<string, string | boolean>, name: string): number | undefined {
  if (!Object.prototype.hasOwnProperty.call(flags, name)) return undefined;
  const raw = flags[name];
  if (typeof raw !== "string" || !raw.trim()) {
    throw new Error(`Invalid --${name} value: expected a positive integer`);
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Invalid --${name} value "${raw}": expected a positive integer`);
  }
  return parsed;
}

export function formatHelp(): string {
  return `quinox v${QUINOX_VERSION} — Automated Harbor 0.25.x Coding Task Factory & Website-Connected CLI

Usage:
  quinox <command> [options]

Task Factory Commands:
  run               Run the full pipeline (inspect -> plan/discover -> generate -> validate-spec [-> check])
                    --repo <path> [--mode <curated|dynamic|all>] [--task-id <id> | --all] [--limit <n>] [--spec <file>] [--out <dir>] [--check] [--mutate] [--allow-dirty] [--json]
  inspect           Verify Git commit, manifests, and source/test map for a Zod checkout
                    --repo <path> [--out <dir>] [--allow-dirty]
  discover          Scan live Zod source files for parity gaps and new dynamic feature opportunities ($0 AST analysis)
                    --repo <path> [--out <dir>] [--limit <n>]
  plan              Score and verify task candidates against the checked-out Zod codebase
                    --repo <path> [--out <dir>] [--include-dynamic] [--dynamic] [--limit <n>] [--allow-dirty]
  generate          Generate Harbor 0.25.x task package(s) from curated or dynamically synthesized blueprints
                    --repo <path> (--task-id <id> | --all | --dynamic | --spec <file>) [--limit <n>] [--out <dir>] [--allow-dirty]
  package           Alias for generate --task-id <id>
                    --repo <path> --task-id <id> [--spec <file>] [--out <dir>] [--allow-dirty]
  validate-spec     Validate Harbor 0.25.x task structure, line endings, and harbor lint
                    --task <task-dir>
  prepare-worktrees Create or clean up isolated base/reference/mutation Git worktrees
                    --repo <path> --task <task-dir> [--worktrees-dir <dir>] [--cleanup]
  check             Run Harbor nop, oracle, and optional mutation validation in Docker
                    --task <task-dir> [--repo <path>] [--out <dir>] [--mutate] [--spec <file>]
  check-all         Run check across every task directory under --tasks-dir
                    --tasks-dir <dir> [--repo <path>] [--out <dir>] [--mutate]

Website Integration Commands:
  connect           Configure the Quinox website endpoint (token stays in env var)
                    --url <https://...> [--api-key-env <VAR>]
  status            Show CLI version, connected website URL, and token env status
  disconnect        Remove saved Quinox website configuration
  publish           Upload a validated Harbor task package to the connected Quinox website
                    --task <task-dir> [--url <https://...>] [--dry-run] [--include-solution]

General:
  --version, -v     Print CLI version
  help, --help, -h  Show this help message
`;
}

async function main(): Promise<void> {
  const { command, flags } = parseCliArgs(process.argv.slice(2));

  if (command === "--version" || command === "-v" || command === "version" || flags.version) {
    process.stdout.write(`${QUINOX_VERSION}\n`);
    return;
  }

  if (command === "help" || command === "--help" || command === "-h" || flags.help) {
    process.stdout.write(formatHelp());
    return;
  }

  switch (command) {
    case "run": {
      const repoPath = requireStringFlag(flags, "repo");
      const outDir = path.resolve(optionalStringFlag(flags, "out") ?? "runs/pipeline");
      const allowDirty = flags["allow-dirty"] === true;
      const runCheck = flags.check === true || flags.mutate === true;
      const mutate = flags.mutate === true;
      const jsonOnly = flags.json === true;
      const taskId = optionalStringFlag(flags, "task-id");
      const specPath = optionalStringFlag(flags, "spec");
      const limit = optionalPositiveIntFlag(flags, "limit");
      const rawMode = optionalStringFlag(flags, "mode") ?? (flags.dynamic === true ? "dynamic" : "curated");
      if (rawMode !== "curated" && rawMode !== "dynamic" && rawMode !== "all") {
        throw new Error(`Invalid --mode "${rawMode}": expected "curated", "dynamic", or "all"`);
      }

      if (!jsonOnly) {
        process.stdout.write(`Quinox v${QUINOX_VERSION} — Running end-to-end task factory pipeline (${rawMode})\n`);
      }

      // 1. Inspect
      const inspectOut = path.join(outDir, "inspect");
      const inspected = inspectRepository(repoPath, { outDir: inspectOut, allowDirty });
      if (!jsonOnly) {
        process.stdout.write(
          `[1/4] inspect       PASS  ${inspected.descriptor.packageName}@${inspected.descriptor.packageVersion} (${inspected.descriptor.baseCommit.slice(0, 12)}, ${inspected.descriptor.packageManager}@${inspected.descriptor.packageManagerVersion})\n`
        );
      }

      // 2. Plan / Discover
      const planOut = path.join(outDir, "plan");
      const planned = planCandidates(repoPath, {
        outDir: planOut,
        allowDirty,
        includeDynamic: rawMode === "all" || Boolean(specPath),
        dynamicOnly: rawMode === "dynamic" && !specPath && !taskId,
        limit,
      });
      const approvedCount = planned.candidates.filter((c) => c.approved).length;
      if (planned.candidates.some((c) => !c.approved)) {
        throw new Error(`Plan stage rejected ${planned.candidates.length - approvedCount} candidate(s).`);
      }
      if (!jsonOnly) {
        process.stdout.write(
          `[2/4] plan          PASS  ${approvedCount}/${planned.candidates.length} candidates approved (12/12 rubric)\n`
        );
      }

      // 3. Generate
      const tasksOut = path.join(outDir, "tasks");
      const worktreesDir = path.join(outDir, ".worktrees");
      let generated;
      if (specPath) {
        generated = [
          generateHarborTask({
            repoPath,
            taskId: taskId ?? "",
            specPath,
            outDir: tasksOut,
            worktreesDir,
            allowDirty,
          }),
        ];
      } else if (taskId) {
        generated = [generateHarborTask({ repoPath, taskId, outDir: tasksOut, worktreesDir, allowDirty })];
      } else if (rawMode === "dynamic") {
        generated = generateDynamicHarborTasks({ repoPath, outDir: tasksOut, worktreesDir, allowDirty, limit });
      } else if (rawMode === "all") {
        generated = [
          ...generateAllHarborTasks({ repoPath, outDir: tasksOut, worktreesDir, allowDirty }),
          ...generateDynamicHarborTasks({ repoPath, outDir: tasksOut, worktreesDir, allowDirty, limit }),
        ];
      } else {
        generated = generateAllHarborTasks({ repoPath, outDir: tasksOut, worktreesDir, allowDirty });
      }
      if (!jsonOnly) {
        process.stdout.write(
          `[3/4] generate      PASS  ${generated.length} Harbor 0.25.x package(s) -> ${tasksOut}\n`
        );
      }

      // 4. Validate specs (+ optional Harbor Docker check)
      const validations = [];
      const checks: TaskValidationReport[] = [];
      for (const g of generated) {
        const spec = await validateHarborTaskSpec(g.taskDir);
        validations.push({ taskId: g.taskId, valid: spec.valid, errors: spec.errors, harborLintExitCode: spec.harborLintExitCode });
        if (!spec.valid) {
          throw new Error(`validate-spec failed for ${g.taskId}: ${spec.errors.join("; ")}`);
        }
        if (runCheck) {
          const rep = await checkHarborTask({
            taskDir: g.taskDir,
            repoPath,
            outDir: path.join(outDir, "harbor-validation"),
            mutate,
            specPath,
          });
          checks.push(rep);
        }
      }

      const summary = {
        schema: "quinox.run.v1",
        mode: rawMode,
        baseCommit: inspected.descriptor.baseCommit,
        packageVersion: inspected.descriptor.packageVersion,
        outDir,
        candidatesApproved: approvedCount,
        generatedTasks: generated.map((g) => g.taskId),
        specValidations: validations,
        harborChecks: checks.map((c) => ({
          taskId: c.taskId,
          overallStatus: c.overallStatus,
          nopReward: c.nop?.reward ?? null,
          oracleReward: c.oracle?.reward ?? null,
          mutationReward: c.mutation?.reward ?? null,
        })),
        passed: checks.length === 0 || checks.every((c) => c.overallStatus === "ready"),
      };
      writeJsonFile(path.join(outDir, "run-summary.json"), summary);

      if (jsonOnly) {
        process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
      } else {
        process.stdout.write(
          `[4/4] validate-spec PASS  ${validations.length}/${validations.length} valid (harbor lint exit 0)\n`
        );
        if (checks.length > 0) {
          for (const c of checks) {
            process.stdout.write(
              `[check] ${c.taskId}  ${c.overallStatus.toUpperCase()}  nop=${c.nop?.reward} oracle=${c.oracle?.reward}${c.mutation ? ` mut=${c.mutation.reward}` : ""}\n`
            );
          }
        }
        process.stdout.write(`Summary saved to ${path.join(outDir, "run-summary.json")}\n`);
      }

      if (!summary.passed) {
        process.exitCode = 1;
      }
      break;
    }

    case "discover": {
      const repoPath = requireStringFlag(flags, "repo");
      const outDir = optionalStringFlag(flags, "out");
      const limit = optionalPositiveIntFlag(flags, "limit");
      const discovered = discoverDynamicBlueprints(repoPath, { limit });
      let outPath: string | undefined;
      if (outDir) {
        outPath = path.join(path.resolve(outDir), "discovered-opportunities.json");
        writeJsonFile(outPath, {
          repoPath: discovered.analysis.repoPath,
          discoveredAt: new Date().toISOString(),
          summary: {
            coreApiExports: discovered.analysis.coreApiExports.length,
            coreRegexExports: discovered.analysis.coreRegexExports.length,
            classicCheckAliases: discovered.analysis.classicCheckAliases.length,
            miniCheckAliases: discovered.analysis.miniCheckAliases.length,
            classicOnlyCheckGaps: discovered.analysis.classicOnlyCheckGaps.map((g) => g.publicName),
          },
          opportunities: discovered.opportunities,
        });
      }
      process.stdout.write(
        JSON.stringify(
          {
            coreApiExports: discovered.analysis.coreApiExports.length,
            coreRegexExports: discovered.analysis.coreRegexExports.length,
            classicOnlyCheckGaps: discovered.analysis.classicOnlyCheckGaps.map((g) => g.publicName),
            discoveredCount: discovered.opportunities.length,
            opportunities: discovered.opportunities,
            outPath,
          },
          null,
          2
        ) + "\n"
      );
      break;
    }

    case "inspect": {
      const repoPath = requireStringFlag(flags, "repo");
      const outDir = optionalStringFlag(flags, "out") ?? "runs/inspect";
      const allowDirty = flags["allow-dirty"] === true;
      const res = inspectRepository(repoPath, { outDir, allowDirty });
      process.stdout.write(
        JSON.stringify(
          {
            baseCommit: res.descriptor.baseCommit,
            packageVersion: res.descriptor.packageVersion,
            packageManager: `${res.descriptor.packageManager}@${res.descriptor.packageManagerVersion}`,
            workspaces: res.descriptor.workspaces,
            descriptorPath: res.descriptorPath,
            mapPath: res.mapPath,
          },
          null,
          2
        ) + "\n"
      );
      break;
    }

    case "plan": {
      const repoPath = requireStringFlag(flags, "repo");
      const outDir = optionalStringFlag(flags, "out") ?? "runs/plan";
      const allowDirty = flags["allow-dirty"] === true;
      const includeDynamic = flags["include-dynamic"] === true;
      const dynamicOnly = flags.dynamic === true;
      const limit = optionalPositiveIntFlag(flags, "limit");
      const res = planCandidates(repoPath, { outDir, allowDirty, includeDynamic, dynamicOnly, limit });
      process.stdout.write(
        JSON.stringify(
          {
            baseCommit: res.baseCommit,
            total: res.candidates.length,
            approved: res.candidates.filter((c) => c.approved).length,
            candidates: res.candidates.map((c) => ({
              id: c.id,
              source: c.source ?? "curated",
              difficulty: c.difficulty,
              surface: c.targetSurface,
              rubric: `${c.rubric.total}/12`,
              approved: c.approved,
            })),
            outPath: res.outPath,
          },
          null,
          2
        ) + "\n"
      );
      if (res.candidates.some((c) => !c.approved)) {
        process.exitCode = 1;
      }
      break;
    }

    case "package":
    case "generate": {
      const repoPath = requireStringFlag(flags, "repo");
      const outDir = optionalStringFlag(flags, "out") ?? "tasks";
      const allowDirty = flags["allow-dirty"] === true;
      const worktreesDir = optionalStringFlag(flags, "worktrees-dir");
      const all = flags.all === true;
      const dynamic = flags.dynamic === true;
      const specPath = optionalStringFlag(flags, "spec");
      const limit = optionalPositiveIntFlag(flags, "limit");
      const taskId = optionalStringFlag(flags, "task-id");

      if (!all && !taskId && !dynamic && !specPath) {
        throw new Error("Specify --task-id <id>, --all, --dynamic, or --spec <file>");
      }

      let generated;
      if (specPath || dynamic) {
        generated = taskId
          ? [generateHarborTask({ repoPath, taskId, specPath, outDir, worktreesDir, allowDirty })]
          : generateDynamicHarborTasks({ repoPath, outDir, worktreesDir, allowDirty, limit, specPath });
      } else if (all) {
        generated = generateAllHarborTasks({ repoPath, outDir, worktreesDir, allowDirty });
      } else {
        generated = [generateHarborTask({ repoPath, taskId: taskId!, outDir, worktreesDir, allowDirty })];
      }

      process.stdout.write(JSON.stringify({ generated }, null, 2) + "\n");
      break;
    }

    case "validate-spec": {
      const taskDir = requireStringFlag(flags, "task");
      const res = await validateHarborTaskSpec(taskDir);
      process.stdout.write(JSON.stringify(res, null, 2) + "\n");
      if (!res.valid) process.exitCode = 1;
      break;
    }

    case "prepare-worktrees": {
      const repoPath = requireStringFlag(flags, "repo");
      const taskDir = requireStringFlag(flags, "task");
      const worktreesDir = optionalStringFlag(flags, "worktrees-dir") ?? ".worktrees";
      const taskId = path.basename(path.resolve(taskDir));

      if (flags.cleanup === true) {
        cleanupWorktrees(repoPath, worktreesDir, taskId);
        process.stdout.write(JSON.stringify({ cleaned: taskId, worktreesDir }, null, 2) + "\n");
      } else {
        const tomlPath = path.join(path.resolve(taskDir), "task.toml");
        if (!fs.existsSync(tomlPath)) {
          throw new Error(`Missing task.toml in ${taskDir}`);
        }
        const recordedCommit = parseMetadataBaseCommit(readUtf8(tomlPath));
        if (!recordedCommit) {
          throw new Error(`task.toml [metadata] missing valid 40-char base_commit in ${tomlPath}`);
        }
        try {
          runGitSync(["cat-file", "-e", `${recordedCommit}^{commit}`], path.resolve(repoPath));
        } catch {
          throw new Error(`Recorded base_commit ${recordedCommit} is unavailable in ${repoPath}`);
        }
        const prepared = prepareWorktrees(repoPath, recordedCommit, worktreesDir, taskId);
        process.stdout.write(JSON.stringify(prepared, null, 2) + "\n");
      }
      break;
    }

    case "check": {
      const taskDir = requireStringFlag(flags, "task");
      const repoPath = optionalStringFlag(flags, "repo");
      const outDir = optionalStringFlag(flags, "out") ?? "runs/harbor-validation";
      const mutate = flags.mutate === true;
      const specPath = optionalStringFlag(flags, "spec");
      const report = await checkHarborTask({ taskDir, repoPath, outDir, mutate, specPath });
      process.stdout.write(JSON.stringify(report, null, 2) + "\n");
      if (report.overallStatus !== "ready") process.exitCode = 1;
      break;
    }

    case "check-all": {
      const tasksDir = path.resolve(requireStringFlag(flags, "tasks-dir"));
      const repoPath = optionalStringFlag(flags, "repo");
      const outDir = optionalStringFlag(flags, "out") ?? "runs/harbor-validation";
      const mutate = flags.mutate === true;
      const taskFolders = fs
        .readdirSync(tasksDir, { withFileTypes: true })
        .filter((e) => e.isDirectory() && fs.existsSync(path.join(tasksDir, e.name, "task.toml")))
        .map((e) => path.join(tasksDir, e.name))
        .sort();

      if (taskFolders.length === 0) {
        throw new Error(`No Harbor task directories found in ${tasksDir}`);
      }

      const reports: TaskValidationReport[] = [];
      for (const dir of taskFolders) {
        const report = await checkHarborTask({ taskDir: dir, repoPath, outDir, mutate });
        reports.push(report);
      }

      const summaryPath = path.join(path.resolve(outDir), "validation-summary.json");
      writeJsonFile(summaryPath, {
        validatedAt: new Date().toISOString(),
        totalTasks: reports.length,
        readyCount: reports.filter((r) => r.overallStatus === "ready").length,
        reports: reports.map((r) => ({
          taskId: r.taskId,
          overallStatus: r.overallStatus,
          nopReward: r.nop?.reward ?? null,
          oracleReward: r.oracle?.reward ?? null,
          mutationReward: r.mutation?.reward ?? null,
        })),
      });

      process.stdout.write(
        JSON.stringify(
          {
            summaryPath,
            readyCount: reports.filter((r) => r.overallStatus === "ready").length,
            totalTasks: reports.length,
            results: reports.map((r) => ({
              taskId: r.taskId,
              overallStatus: r.overallStatus,
              nop: r.nop?.reward,
              oracle: r.oracle?.reward,
              mutation: r.mutation?.reward,
            })),
          },
          null,
          2
        ) + "\n"
      );

      if (reports.some((r) => r.overallStatus !== "ready")) {
        process.exitCode = 1;
      }
      break;
    }

    case "connect": {
      const url = requireStringFlag(flags, "url");
      const apiKeyEnv = optionalStringFlag(flags, "api-key-env");
      const cfg = connectWebsite({ url, apiKeyEnv });
      process.stdout.write(JSON.stringify(cfg, null, 2) + "\n");
      break;
    }

    case "status": {
      const status = getConnectionStatus(QUINOX_VERSION);
      process.stdout.write(JSON.stringify(status, null, 2) + "\n");
      break;
    }

    case "disconnect": {
      const res = disconnectWebsite();
      process.stdout.write(JSON.stringify(res, null, 2) + "\n");
      break;
    }

    case "publish": {
      const taskDir = requireStringFlag(flags, "task");
      const endpointOverride = optionalStringFlag(flags, "url");
      const dryRun = flags["dry-run"] === true;
      const includeSolution = flags["include-solution"] === true;
      const res = await publishTaskToWebsite(taskDir, { dryRun, includeSolution, endpointOverride });
      process.stdout.write(JSON.stringify(res, null, 2) + "\n");
      break;
    }

    default:
      throw new Error(`Unknown command "${command}". Run "quinox help" for usage.`);
  }
}

function isCliEntrypoint(): boolean {
  if (!process.argv[1]) return false;
  try {
    const argvPath = fs.realpathSync(path.resolve(process.argv[1]));
    const modulePath = fs.realpathSync(fileURLToPath(import.meta.url));
    return process.platform === "win32"
      ? argvPath.toLowerCase() === modulePath.toLowerCase()
      : argvPath === modulePath;
  } catch {
    return false;
  }
}

if (isCliEntrypoint()) {
  main().catch((err: unknown) => {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  });
}
