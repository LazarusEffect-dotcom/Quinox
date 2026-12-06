import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { formatHelp, parseCliArgs } from "./cli.js";
import { ZOD_BASE_COMMIT, ZOD_TASK_BLUEPRINTS } from "./catalog/zod-tasks.js";
import { buildEnvironmentDockerfile, buildSolveSh, buildTaskToml, buildTestSh } from "./harbor/generator.js";
import { validateHarborTaskSpec } from "./harbor/validator.js";
import { scoreRubric } from "./planning/rubric.js";
import { validatePatchHygiene } from "./reference/patch.js";
import { assertWithinRoot, hasCrlf, writeLfFile } from "./utils/fs.js";

test("parseCliArgs parses commands, string flags, and boolean flags", () => {
  const parsed = parseCliArgs(["check-all", "--tasks-dir", "tasks", "--mutate"]);
  assert.equal(parsed.command, "check-all");
  assert.equal(parsed.flags["tasks-dir"], "tasks");
  assert.equal(parsed.flags.mutate, true);
  assert.throws(() => parseCliArgs(["inspect", "positional"]), /Unexpected positional/);
});

test("formatHelp documents all required CLI commands", () => {
  const help = formatHelp();
  for (const cmd of ["inspect", "plan", "generate", "package", "validate-spec", "prepare-worktrees", "check", "check-all"]) {
    assert.ok(help.includes(cmd), `help missing ${cmd}`);
  }
});

test("writeLfFile normalizes CRLF to LF and assertWithinRoot prevents traversal", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zod-task-fs-"));
  try {
    const file = path.join(tmp, "script.sh");
    writeLfFile(file, "#!/usr/bin/env bash\r\necho ok\r\n");
    assert.equal(hasCrlf(file), false);
    assert.throws(() => assertWithinRoot(tmp, "../outside.txt"), /escapes root/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("validatePatchHygiene accepts clean packages/zod/src diffs and rejects lockfile/version edits", () => {
  const clean = `diff --git a/packages/zod/src/v4/core/api.ts b/packages/zod/src/v4/core/api.ts
--- a/packages/zod/src/v4/core/api.ts
+++ b/packages/zod/src/v4/core/api.ts
@@ -1,1 +1,2 @@
 // ok
+export const x = 1;
`;
  const resClean = validatePatchHygiene(clean);
  assert.equal(resClean.valid, true);
  assert.deepEqual(resClean.changedFiles, ["packages/zod/src/v4/core/api.ts"]);

  const dirty = `diff --git a/pnpm-lock.yaml b/pnpm-lock.yaml
--- a/pnpm-lock.yaml
+++ b/pnpm-lock.yaml
@@ -1,1 +1,1 @@
-a
+b
`;
  const resDirty = validatePatchHygiene(dirty);
  assert.equal(resDirty.valid, false);
  assert.ok(resDirty.violations.some((v) => v.includes("lockfile")));
});

test("scoreRubric enforces minimum 10/12 and non-zero critical dimensions", () => {
  const passing = scoreRubric({
    clarity: 2,
    scope: 2,
    testability: 2,
    repositoryFit: 2,
    regressionRisk: 1,
    reproducibility: 2,
  });
  assert.equal(passing.total, 11);
  assert.equal(passing.passed, true);

  const zeroTestability = scoreRubric({
    clarity: 2,
    scope: 2,
    testability: 0,
    repositoryFit: 2,
    regressionRisk: 2,
    reproducibility: 2,
  });
  assert.equal(zeroTestability.total, 10);
  assert.equal(zeroTestability.passed, false);
});

test("5 distinct Zod task blueprints produce valid Harbor 0.25.x file templates", () => {
  assert.equal(ZOD_TASK_BLUEPRINTS.length, 5);
  const ids = new Set(ZOD_TASK_BLUEPRINTS.map((b) => b.id));
  assert.equal(ids.size, 5);

  const bp = ZOD_TASK_BLUEPRINTS[0]!;
  const toml = buildTaskToml(bp, ZOD_BASE_COMMIT, "https://github.com/colinhacks/zod");
  assert.ok(toml.includes(`base_commit = "${ZOD_BASE_COMMIT}"`));
  assert.ok(toml.includes('version = "1.4"'));

  const df = buildEnvironmentDockerfile(ZOD_BASE_COMMIT, "https://github.com/colinhacks/zod");
  assert.ok(df.includes("@sha256:"));
  assert.ok(!df.includes("/solution"));
  assert.ok(!df.includes("/tests"));

  const solveSh = buildSolveSh();
  assert.ok(solveSh.includes("git apply --verbose /solution/reference.patch"));
  assert.ok(solveSh.includes('export PATH="/root/.nub/bin:${PATH}"'));

  const testSh = buildTestSh(bp);
  assert.ok(testSh.includes("/logs/verifier/reward.txt"));
  assert.ok(testSh.includes("/tests/fail_to_pass.json"));
  assert.ok(testSh.includes("/tests/pass_to_pass.json"));
  assert.ok(testSh.includes('P2P_EXIT="$P2P_EXIT" F2P_EXIT="$F2P_EXIT" node -e'));
  assert.ok(testSh.includes('String(reward) + "\\n"'));
  assert.ok(testSh.includes('JSON.stringify(details, null, 2) + "\\n"'));
});

test("validateHarborTaskSpec detects missing files and CRLF scripts", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zod-task-spec-"));
  try {
    fs.writeFileSync(path.join(tmp, "task.toml"), 'version = "1.4"\n[metadata]\nbase_commit = "bad"\n');
    const res = await validateHarborTaskSpec(tmp);
    assert.equal(res.valid, false);
    assert.ok(res.errors.some((e) => e.includes("Missing required file")));
    assert.ok(res.errors.some((e) => e.includes("base_commit")));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});
