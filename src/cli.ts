#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { generateAllHarborTasks, generateHarborTask } from "./harbor/generator.js";
import { validateHarborTaskSpec } from "./harbor/validator.js";
import { inspectRepository } from "./inspect/repository.js";
import { planCandidates } from "./planning/candidates.js";
import { cleanupWorktrees, prepareWorktrees } from "./reference/worktree.js";
import type { TaskValidationReport } from "./types.js";
import { writeJsonFile } from "./utils/fs.js";
import { checkHarborTask } from "./validation/checker.js";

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

export function formatHelp(): string {
  return `zod-task — Automated Harbor 0.25.x Coding Task Factory for colinhacks/zod

Usage:
  zod-task <command> [options]

Commands:
  inspect           Verify Git commit, manifests, and source/test map for a Zod checkout
                    --repo <path> [--out <dir>] [--allow-dirty]
  plan              Score and verify task candidates against the checked-out Zod codebase
                    --repo <path> [--out <dir>] [--allow-dirty]
  generate          Generate Harbor 0.25.x task package(s) from verified blueprints
                    --repo <path> (--task-id <id> | --all) [--out <dir>] [--allow-dirty]
  package           Alias for generate --task-id <id>
                    --repo <path> --task-id <id> [--out <dir>] [--allow-dirty]
  validate-spec     Validate Harbor 0.25.x task structure, line endings, and harbor lint
                    --task <task-dir>
  prepare-worktrees Create or clean up isolated base/reference/mutation Git worktrees
                    --repo <path> --task <task-dir> [--worktrees-dir <dir>] [--cleanup]
  check             Run Harbor nop, oracle, and optional mutation validation in Docker
                    --task <task-dir> [--repo <path>] [--out <dir>] [--mutate]
  check-all         Run check across every task directory under --tasks-dir
                    --tasks-dir <dir> [--repo <path>] [--out <dir>] [--mutate]
  help              Show this help message
`;
}

async function main(): Promise<void> {
  const { command, flags } = parseCliArgs(process.argv.slice(2));

  if (command === "help" || command === "--help" || command === "-h" || flags.help) {
    process.stdout.write(formatHelp());
    return;
  }

  switch (command) {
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
      const res = planCandidates(repoPath, { outDir, allowDirty });
      process.stdout.write(
        JSON.stringify(
          {
            baseCommit: res.baseCommit,
            total: res.candidates.length,
            approved: res.candidates.filter((c) => c.approved).length,
            candidates: res.candidates.map((c) => ({
              id: c.id,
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
      const taskId = optionalStringFlag(flags, "task-id");

      if (!all && !taskId) {
        throw new Error("Specify either --task-id <id> or --all");
      }

      const generated = all
        ? generateAllHarborTasks({ repoPath, outDir, worktreesDir, allowDirty })
        : [generateHarborTask({ repoPath, taskId: taskId!, outDir, worktreesDir, allowDirty })];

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
        const { descriptor } = inspectRepository(repoPath);
        const prepared = prepareWorktrees(repoPath, descriptor.baseCommit, worktreesDir, taskId);
        process.stdout.write(JSON.stringify(prepared, null, 2) + "\n");
      }
      break;
    }

    case "check": {
      const taskDir = requireStringFlag(flags, "task");
      const repoPath = optionalStringFlag(flags, "repo");
      const outDir = optionalStringFlag(flags, "out") ?? "runs/harbor-validation";
      const mutate = flags.mutate === true;
      const report = await checkHarborTask({ taskDir, repoPath, outDir, mutate });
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

    default:
      throw new Error(`Unknown command "${command}". Run "zod-task help" for usage.`);
  }
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]).toLowerCase() ===
    path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")).toLowerCase();

if (isEntrypoint) {
  main().catch((err: unknown) => {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  });
}
