import fs from "node:fs";
import path from "node:path";
import { resolveBlueprint } from "../dynamic/synthesizer.js";
import { validateHarborTaskSpec } from "../harbor/validator.js";
import { validatePatchHygiene } from "../reference/patch.js";
import type { HarborRunOutcome, TaskValidationReport, VerifierDetails } from "../types.js";
import { readUtf8, writeJsonFile } from "../utils/fs.js";
import { runCommand } from "../utils/runner.js";
import { runMutationControl } from "./mutation.js";

/** Find the verifier directory produced under a Harbor job output folder. */
function findVerifierArtifact(jobDir: string, filename: string): string | undefined {
  if (!fs.existsSync(jobDir)) return undefined;
  const stack = [jobDir];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    for (const entry of fs.readdirSync(curr, { withFileTypes: true })) {
      const full = path.join(curr, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile() && entry.name === filename && curr.endsWith(`${path.sep}verifier`)) {
        return full;
      }
    }
  }
  return undefined;
}

/** Run `harbor run -p <taskDir> -a <agent> -k 1 -o <jobDir> --no-delete -y` and parse reward. */
export async function executeHarborCheck(options: {
  taskDir: string;
  agent: "nop" | "oracle";
  modeLabel: "nop" | "oracle" | "mutation";
  outDir: string;
  timeoutMs?: number;
}): Promise<HarborRunOutcome> {
  const resolvedTask = path.resolve(options.taskDir);
  const jobDir = path.resolve(options.outDir, options.modeLabel);
  fs.rmSync(jobDir, { recursive: true, force: true });
  fs.mkdirSync(jobDir, { recursive: true });

  const run = await runCommand({
    name: `harbor-${options.modeLabel}`,
    command: [
      "harbor",
      "run",
      "-p",
      resolvedTask,
      "-a",
      options.agent,
      "-k",
      "1",
      "-o",
      jobDir,
      "--no-delete",
      "-y",
    ],
    cwd: resolvedTask,
    timeoutMs: options.timeoutMs ?? 900_000,
    logDir: path.join(options.outDir, "logs"),
  });

  const rewardPath = findVerifierArtifact(jobDir, "reward.txt");
  const detailsPath = findVerifierArtifact(jobDir, "reward-details.json");

  let reward: number | null = null;
  if (rewardPath && fs.existsSync(rewardPath)) {
    const raw = readUtf8(rewardPath).trim();
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      reward = parsed;
    }
  }

  let details: VerifierDetails | undefined;
  if (detailsPath && fs.existsSync(detailsPath)) {
    try {
      details = JSON.parse(readUtf8(detailsPath)) as VerifierDetails;
    } catch {
      // ignore parse failure
    }
  }

  let passedExpectation = false;
  if (reward !== null && run.evidence.exitCode === 0) {
    if (options.modeLabel === "nop") {
      const regOk = details ? details.regression.failed === 0 && details.regression.total > 0 : true;
      passedExpectation = reward === 0 && regOk;
    } else if (options.modeLabel === "oracle") {
      const featOk = details ? details.feature.failed === 0 && details.feature.total > 0 : true;
      const regOk = details ? details.regression.failed === 0 && details.regression.total > 0 : true;
      passedExpectation = reward === 1 && featOk && regOk;
    } else {
      passedExpectation = reward < 1;
    }
  }

  return {
    mode: options.modeLabel,
    exitCode: run.evidence.exitCode,
    timedOut: run.evidence.timedOut,
    durationMs: run.evidence.durationMs,
    reward,
    details,
    jobDir,
    passedExpectation,
    error: passedExpectation
      ? undefined
      : `Unexpected ${options.modeLabel} outcome: exitCode=${run.evidence.exitCode}, reward=${reward}`,
  };
}

/** Validate a Harbor task end-to-end: static spec, patch hygiene, nop, oracle, and optional mutation control. */
export async function checkHarborTask(options: {
  taskDir: string;
  repoPath?: string;
  outDir: string;
  mutate?: boolean;
  specPath?: string;
}): Promise<TaskValidationReport> {
  const resolvedTask = path.resolve(options.taskDir);
  const taskId = path.basename(resolvedTask);
  const outRoot = path.resolve(options.outDir, taskId);
  fs.mkdirSync(outRoot, { recursive: true });

  const specValidation = await validateHarborTaskSpec(resolvedTask);
  const patchPath = path.join(resolvedTask, "solution", "reference.patch");
  const patchContent = fs.existsSync(patchPath) ? readUtf8(patchPath) : "";
  const patchHygiene = validatePatchHygiene(patchContent);

  const nop = await executeHarborCheck({
    taskDir: resolvedTask,
    agent: "nop",
    modeLabel: "nop",
    outDir: outRoot,
  });

  const oracle = await executeHarborCheck({
    taskDir: resolvedTask,
    agent: "oracle",
    modeLabel: "oracle",
    outDir: outRoot,
  });

  let mutation: (HarborRunOutcome & { mutationDescription: string }) | undefined;
  if (options.mutate) {
    const repoPath = options.repoPath ?? path.resolve(resolvedTask, "..", "..", "zod-repo");
    const bp = resolveBlueprint(repoPath, taskId, options.specPath);
    const baseCommit = specValidation.baseCommit ?? "HEAD";
    mutation = await runMutationControl({
      taskDir: resolvedTask,
      repoPath,
      baseCommit,
      blueprint: bp,
      outDir: outRoot,
    });
  }

  const allPassed =
    specValidation.valid &&
    patchHygiene.valid &&
    nop.passedExpectation &&
    oracle.passedExpectation &&
    (!mutation || mutation.passedExpectation);

  const report: TaskValidationReport = {
    taskId,
    baseCommit: specValidation.baseCommit ?? "unknown",
    validatedAt: new Date().toISOString(),
    specValidation,
    patchHygiene,
    nop,
    oracle,
    mutation,
    overallStatus: allPassed ? "ready" : "validation_failed",
  };

  writeJsonFile(path.join(resolvedTask, "validation", "report.json"), report);
  writeJsonFile(path.join(outRoot, "report.json"), report);
  return report;
}
