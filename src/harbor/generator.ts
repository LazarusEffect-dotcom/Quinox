import fs from "node:fs";
import path from "node:path";
import { ZOD_TASK_BLUEPRINTS } from "../catalog/zod-tasks.js";
import { discoverDynamicBlueprints, resolveBlueprint } from "../dynamic/synthesizer.js";
import { inspectRepository } from "../inspect/repository.js";
import { verifyBlueprintAgainstRepo } from "../planning/candidates.js";
import { applyFileEdits, captureGitPatch, validatePatchHygiene } from "../reference/patch.js";
import { cleanupWorktrees, prepareWorktrees } from "../reference/worktree.js";
import type { TaskBlueprint } from "../types.js";
import { writeJsonFile, writeLfFile } from "../utils/fs.js";

const PINNED_NODE_IMAGE =
  "node:24.13.0-bookworm-slim@sha256:4660b1ca8b28d6d1906fd644abe34b2ed81d15434d26d845ef0aced307cf4b6f";
const NUB_INSTALL_URL =
  "https://raw.githubusercontent.com/nubjs/nub/0ae8783f1f93763c56dfc827892cfb679e8a0a77/install.sh";
const CANONICAL_ZOD_CLONE_URL = "https://github.com/colinhacks/zod.git";

/** Validate that a clone URL is an allowed HTTPS GitHub/Zod origin with no credentials or shell metacharacters. */
export function resolveSafeCloneUrl(repositoryUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(repositoryUrl);
  } catch {
    return CANONICAL_ZOD_CLONE_URL;
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
    throw new Error(`Unsafe repository URL for container clone: "${repositoryUrl}"`);
  }
  if (!/^[A-Za-z0-9._:/-]+$/.test(parsed.toString())) {
    throw new Error(`Repository URL contains disallowed characters: "${repositoryUrl}"`);
  }
  const href = parsed.toString().replace(/\/$/, "");
  return href.endsWith(".git") ? href : `${href}.git`;
}

/** Build the Harbor 0.25.x task.toml manifest for a Zod feature task. */
export function buildTaskToml(bp: TaskBlueprint, baseCommit: string, repositoryUrl: string): string {
  const keywordsToml = bp.keywords.map((k) => JSON.stringify(k)).join(", ");
  return `version = "1.4"

[task]
name = ${JSON.stringify(bp.packageName)}
version = "1.0.0"
description = ${JSON.stringify(bp.description)}
keywords = [${keywordsToml}]

[metadata]
task_id = ${JSON.stringify(bp.id)}
title = ${JSON.stringify(bp.title)}
repository = ${JSON.stringify(repositoryUrl)}
base_commit = ${JSON.stringify(baseCommit)}
license = "MIT"
language = "typescript"
package_name = "zod"
package_version = "4.6.7"
test_runner = "vitest"
target_surface = ${JSON.stringify(bp.targetSurface)}
difficulty = ${JSON.stringify(bp.difficulty)}
category = "feature-development"

[verifier]
timeout_sec = 600.0

[agent]
timeout_sec = 1800.0

[environment]
build_timeout_sec = 900.0
cpus = 2
memory_mb = 4096
storage_mb = 10240
workdir = "/workspace"
`;
}

/** Build the shared Docker environment Dockerfile pinned to the verified base commit. */
export function buildEnvironmentDockerfile(baseCommit: string, repositoryUrl: string): string {
  const cloneUrl = resolveSafeCloneUrl(repositoryUrl);
  if (!/^[0-9a-f]{40}$/.test(baseCommit)) {
    throw new Error(`Invalid baseCommit SHA for Dockerfile: "${baseCommit}"`);
  }
  return `FROM ${PINNED_NODE_IMAGE}

ENV DEBIAN_FRONTEND=noninteractive
ENV PATH="/root/.nub/bin:\${PATH}"

RUN apt-get update -qq \\
    && apt-get install -y --no-install-recommends ca-certificates curl git patch bash \\
    && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL ${NUB_INSTALL_URL} | bash -s -- 0.8.3 \\
    && nub --version

WORKDIR /workspace

RUN ["git", "clone", "${cloneUrl}", "/workspace"]
RUN git checkout ${baseCommit} \\
    && test "$(git rev-parse HEAD)" = "${baseCommit}"

RUN nub install --frozen-lockfile \\
    && nub run build
`;
}

/** Build solution/solve.sh that applies the reference patch and rebuilds Zod. */
export function buildSolveSh(): string {
  return `#!/usr/bin/env bash
set -euo pipefail

export PATH="/root/.nub/bin:\${PATH}"
cd /workspace
git apply --verbose /solution/reference.patch
nub run build
`;
}

/** Build tests/test.sh that runs pass_to_pass and fail_to_pass Vitest suites and writes Harbor reward.txt. */
export function buildTestSh(bp: TaskBlueprint): string {
  const testBasename = path.posix.basename(bp.featureTestRepoPath);
  const targetRelDir = path.posix.dirname(bp.featureTestRepoPath);

  return `#!/usr/bin/env bash
set -u

mkdir -p /logs/verifier
cd /workspace

P2P_FILES=()
while IFS= read -r line; do
  [ -n "$line" ] && P2P_FILES+=("$line")
done < <(node -e 'const fs=require("fs"); for (const f of JSON.parse(fs.readFileSync("/tests/pass_to_pass.json","utf8"))) console.log(f);')

F2P_FILES=()
while IFS= read -r line; do
  [ -n "$line" ] && F2P_FILES+=("$line")
done < <(node -e 'const fs=require("fs"); for (const f of JSON.parse(fs.readFileSync("/tests/fail_to_pass.json","utf8"))) console.log(f);')

export PATH="/root/.nub/bin:\${PATH}"

P2P_EXIT=0
if [ "\${#P2P_FILES[@]}" -gt 0 ]; then
  nub exec --node vitest run --reporter=json --outputFile=/logs/verifier/p2p.json "\${P2P_FILES[@]}" > /logs/verifier/p2p.stdout.log 2> /logs/verifier/p2p.stderr.log || P2P_EXIT=$?
fi

if ! mkdir -p ${JSON.stringify(targetRelDir)} || ! cp "/tests/${testBasename}" ${JSON.stringify(bp.featureTestRepoPath)}; then
  echo "Verifier staging failed for ${bp.featureTestRepoPath}" > /logs/verifier/f2p.stderr.log
  echo "0" > /logs/verifier/reward.txt
  exit 1
fi

F2P_EXIT=0
if [ "\${#F2P_FILES[@]}" -gt 0 ]; then
  nub exec --node vitest run --reporter=json --outputFile=/logs/verifier/f2p.json "\${F2P_FILES[@]}" > /logs/verifier/f2p.stdout.log 2> /logs/verifier/f2p.stderr.log || F2P_EXIT=$?
fi

P2P_EXIT="$P2P_EXIT" F2P_EXIT="$F2P_EXIT" node -e '
const fs = require("fs");
function readReport(file) {
  try {
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}
const p2pExit = Number(process.env.P2P_EXIT || 0);
const f2pExit = Number(process.env.F2P_EXIT || 0);
const p2p = readReport("/logs/verifier/p2p.json");
const f2p = readReport("/logs/verifier/f2p.json");

const p2pPassed = p2p ? Number(p2p.numPassedTests || 0) : 0;
const p2pFailed = p2p ? Number(p2p.numFailedTests || 0) : 0;
const p2pPending = p2p ? Number(p2p.numPendingTests || 0) : 0;
const p2pTotal = p2p ? Number(p2p.numTotalTests || 0) : 0;
const p2pSuiteFailed = p2p ? Number(p2p.numFailedTestSuites || 0) : 1;

const f2pPassed = f2p ? Number(f2p.numPassedTests || 0) : 0;
const f2pFailed = f2p ? Number(f2p.numFailedTests || 0) : 0;
const f2pPending = f2p ? Number(f2p.numPendingTests || 0) : 0;
const f2pTotal = f2p ? Number(f2p.numTotalTests || 0) : 0;
const f2pSuiteFailed = f2p ? Number(f2p.numFailedTestSuites || 0) : 1;

let reward = 0.0;
const regressionOk =
  p2pExit === 0 &&
  p2p !== null &&
  p2pTotal > 0 &&
  p2pFailed === 0 &&
  p2pPending === 0 &&
  p2pPassed === p2pTotal &&
  p2pSuiteFailed === 0;

if (!regressionOk) {
  reward = 0.0;
} else if (f2p !== null && f2pTotal > 0) {
  if (
    f2pExit === 0 &&
    f2pFailed === 0 &&
    f2pPending === 0 &&
    f2pPassed === f2pTotal &&
    f2pSuiteFailed === 0
  ) {
    reward = 1.0;
  } else {
    const ratio = Number((f2pPassed / f2pTotal).toFixed(4));
    reward = ratio >= 1 ? 0.9999 : ratio;
  }
}

const details = {
  reward,
  regression: { passed: p2pPassed, failed: p2pFailed, pending: p2pPending, total: p2pTotal, exitCode: p2pExit },
  feature: { passed: f2pPassed, failed: f2pFailed, pending: f2pPending, total: f2pTotal, exitCode: f2pExit }
};
fs.writeFileSync("/logs/verifier/reward.txt", String(reward) + "\\n", "utf8");
fs.writeFileSync("/logs/verifier/reward-details.json", JSON.stringify(details, null, 2) + "\\n", "utf8");
'
`;
}

export interface GeneratedTaskResult {
  taskId: string;
  taskDir: string;
  baseCommit: string;
  changedFiles: string[];
}

/** Generate a complete Harbor 0.25.x task package from a concrete TaskBlueprint object. */
export function generateHarborTaskFromBlueprint(options: {
  repoPath: string;
  blueprint: TaskBlueprint;
  outDir: string;
  worktreesDir?: string;
  allowDirty?: boolean;
  source?: "curated" | "dynamic";
}): GeneratedTaskResult {
  const { descriptor } = inspectRepository(options.repoPath, { allowDirty: options.allowDirty });
  const bp = options.blueprint;
  const candidate = verifyBlueprintAgainstRepo(options.repoPath, bp, options.source ?? "curated");
  if (!candidate.approved) {
    throw new Error(
      `Candidate ${bp.id} was rejected: alreadyExistsInRepo=${candidate.alreadyExistsInRepo}, hits=${candidate.existingSymbolHits.join(",")}`
    );
  }

  const taskDir = path.resolve(options.outDir, bp.id);
  const worktreesRoot = path.resolve(
    options.worktreesDir ?? path.join(path.dirname(path.resolve(options.outDir)), ".worktrees")
  );

  // Clean previous task package artifacts cleanly before regenerating
  fs.mkdirSync(taskDir, { recursive: true });

  const prepared = prepareWorktrees(options.repoPath, descriptor.baseCommit, worktreesRoot, bp.id);
  try {
    applyFileEdits(prepared.referenceWorktree, bp.referenceEdits);
    const referencePatch = captureGitPatch(prepared.referenceWorktree);
    const hygiene = validatePatchHygiene(referencePatch, prepared.baseWorktree);
    if (!hygiene.valid) {
      throw new Error(`Patch hygiene failed for ${bp.id}: ${hygiene.violations.join("; ")}`);
    }

    // Write Harbor 0.25.x core files
    writeLfFile(path.join(taskDir, "task.toml"), buildTaskToml(bp, descriptor.baseCommit, descriptor.repositoryUrl));
    writeLfFile(path.join(taskDir, "instruction.md"), bp.instructionMarkdown);
    writeLfFile(
      path.join(taskDir, "environment", "Dockerfile"),
      buildEnvironmentDockerfile(descriptor.baseCommit, descriptor.repositoryUrl)
    );
    writeLfFile(path.join(taskDir, "solution", "reference.patch"), referencePatch);
    writeLfFile(path.join(taskDir, "solution", "solve.sh"), buildSolveSh());

    const testBasename = path.posix.basename(bp.featureTestRepoPath);
    writeLfFile(path.join(taskDir, "tests", testBasename), bp.featureTestContent);
    writeJsonFile(path.join(taskDir, "tests", "fail_to_pass.json"), bp.failToPassTests);
    writeJsonFile(path.join(taskDir, "tests", "pass_to_pass.json"), bp.passToPassTests);
    writeLfFile(path.join(taskDir, "tests", "test.sh"), buildTestSh(bp));

    writeLfFile(
      path.join(taskDir, "README.md"),
      `# ${bp.id}: ${bp.title}

- **Format:** Harbor 0.25.x
- **Repository:** \`${descriptor.repositoryUrl}\`
- **Base Commit:** \`${descriptor.baseCommit}\` (\`zod@${descriptor.packageVersion}\`)
- **Target Surface:** \`${bp.targetSurface}\`
- **Difficulty:** \`${bp.difficulty}\`

## Harbor Validation Commands

\`\`\`bash
harbor run -p tasks/${bp.id} -a nop -k 1 -o runs/harbor/${bp.id}-nop --no-delete -y
harbor run -p tasks/${bp.id} -a oracle -k 1 -o runs/harbor/${bp.id}-oracle --no-delete -y
\`\`\`
`
    );

    return {
      taskId: bp.id,
      taskDir,
      baseCommit: descriptor.baseCommit,
      changedFiles: hygiene.changedFiles,
    };
  } finally {
    cleanupWorktrees(options.repoPath, worktreesRoot, bp.id);
  }
}

/** Generate a complete Harbor 0.25.x task package by taskId (curated, discovered dynamic, or --spec). */
export function generateHarborTask(options: {
  repoPath: string;
  taskId: string;
  outDir: string;
  worktreesDir?: string;
  allowDirty?: boolean;
  specPath?: string;
}): GeneratedTaskResult {
  const bp = resolveBlueprint(options.repoPath, options.taskId, options.specPath);
  return generateHarborTaskFromBlueprint({
    repoPath: options.repoPath,
    blueprint: bp,
    outDir: options.outDir,
    worktreesDir: options.worktreesDir,
    allowDirty: options.allowDirty,
  });
}

/** Generate Harbor 0.25.x tasks for all curated Zod blueprints. */
export function generateAllHarborTasks(options: {
  repoPath: string;
  outDir: string;
  worktreesDir?: string;
  allowDirty?: boolean;
}): GeneratedTaskResult[] {
  return ZOD_TASK_BLUEPRINTS.map((bp) =>
    generateHarborTaskFromBlueprint({
      repoPath: options.repoPath,
      blueprint: bp,
      outDir: options.outDir,
      worktreesDir: options.worktreesDir,
      allowDirty: options.allowDirty,
      source: "curated",
    })
  );
}

/** Generate Harbor 0.25.x tasks dynamically from live source analysis (or a custom JSON spec file). */
export function generateDynamicHarborTasks(options: {
  repoPath: string;
  outDir: string;
  worktreesDir?: string;
  allowDirty?: boolean;
  limit?: number;
  specPath?: string;
}): GeneratedTaskResult[] {
  if (options.specPath) {
    const bp = resolveBlueprint(options.repoPath, "", options.specPath);
    return [
      generateHarborTaskFromBlueprint({
        repoPath: options.repoPath,
        blueprint: bp,
        outDir: options.outDir,
        worktreesDir: options.worktreesDir,
        allowDirty: options.allowDirty,
        source: "dynamic",
      }),
    ];
  }
  const { blueprints } = discoverDynamicBlueprints(options.repoPath, { limit: options.limit });
  return blueprints.map((bp) =>
    generateHarborTaskFromBlueprint({
      repoPath: options.repoPath,
      blueprint: bp,
      outDir: options.outDir,
      worktreesDir: options.worktreesDir,
      allowDirty: options.allowDirty,
      source: "dynamic",
    })
  );
}
