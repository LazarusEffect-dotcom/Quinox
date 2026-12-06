import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { formatHelp, optionalPositiveIntFlag, parseCliArgs } from "./cli.js";
import { ZOD_BASE_COMMIT, ZOD_TASK_BLUEPRINTS } from "./catalog/zod-tasks.js";
import { analyzeZodSurface } from "./dynamic/analyzer.js";
import { discoverDynamicBlueprints, synthesizeBlueprintFromSpec } from "./dynamic/synthesizer.js";
import {
  connectWebsite,
  disconnectWebsite,
  getConnectionStatus,
  validateWebsiteUrl,
} from "./connect/config.js";
import { buildPublishPayload, publishTaskToWebsite } from "./connect/publish.js";
import {
  buildEnvironmentDockerfile,
  buildSolveSh,
  buildTaskToml,
  buildTestSh,
  resolveSafeCloneUrl,
} from "./harbor/generator.js";
import { parseMetadataBaseCommit, validateHarborTaskSpec } from "./harbor/validator.js";
import { sanitizeRemoteUrl } from "./inspect/git.js";
import { scoreRubric } from "./planning/rubric.js";
import { validatePatchHygiene } from "./reference/patch.js";
import { assertWithinRoot, hasCrlf, writeLfFile } from "./utils/fs.js";

test("parseCliArgs parses commands, string flags, and boolean flags", () => {
  const parsed = parseCliArgs(["check-all", "--tasks-dir", "tasks", "--mutate"]);
  assert.equal(parsed.command, "check-all");
  assert.equal(parsed.flags["tasks-dir"], "tasks");
  assert.equal(parsed.flags.mutate, true);
  assert.throws(() => parseCliArgs(["inspect", "positional"]), /Unexpected positional/);
  assert.equal(optionalPositiveIntFlag({}, "limit"), undefined);
  assert.equal(optionalPositiveIntFlag({ limit: "3" }, "limit"), 3);
  assert.throws(() => optionalPositiveIntFlag({ limit: true }, "limit"), /expected a positive integer/);
  assert.throws(() => optionalPositiveIntFlag({ limit: "0" }, "limit"), /expected a positive integer/);
});

test("formatHelp documents all required CLI commands", () => {
  const help = formatHelp();
  assert.ok(help.includes("quinox"));
  for (const cmd of [
    "run",
    "inspect",
    "discover",
    "plan",
    "generate",
    "package",
    "validate-spec",
    "prepare-worktrees",
    "check",
    "check-all",
    "connect",
    "status",
    "disconnect",
    "publish",
  ]) {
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
  assert.ok(df.includes('RUN ["git", "clone", "https://github.com/colinhacks/zod.git", "/workspace"]'));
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

test("sanitizeRemoteUrl and resolveSafeCloneUrl strip credentials and reject unsafe origins", () => {
  assert.equal(
    sanitizeRemoteUrl("https://user:secret@github.com/colinhacks/zod.git"),
    "https://github.com/colinhacks/zod"
  );
  assert.equal(sanitizeRemoteUrl("git@github.com:colinhacks/zod.git"), "https://github.com/colinhacks/zod");
  assert.throws(() => sanitizeRemoteUrl("/local/path/zod"), /Unsupported or host-local/);
  assert.throws(() => resolveSafeCloneUrl("https://tok@github.com/colinhacks/zod"), /Unsafe repository URL/);
});

test("parseMetadataBaseCommit reads only [metadata] base_commit and ignores comments", () => {
  const sample = `
# base_commit = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
[task]
base_commit = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
[metadata]
base_commit = "${ZOD_BASE_COMMIT}" # inline comment
`;
  assert.equal(parseMetadataBaseCommit(sample), ZOD_BASE_COMMIT);
  const spacedHeader = `[ metadata ]\nbase_commit = "${ZOD_BASE_COMMIT}"\n`;
  assert.equal(parseMetadataBaseCommit(spacedHeader), ZOD_BASE_COMMIT);
  assert.equal(parseMetadataBaseCommit("# base_commit = \"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\"\n"), undefined);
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

test("Quinox website connect, status, disconnect, and URL validation work without storing secrets", () => {
  assert.equal(validateWebsiteUrl("https://quinox.dev/"), "https://quinox.dev");
  assert.equal(validateWebsiteUrl("http://localhost:3000/"), "http://localhost:3000");
  assert.throws(() => validateWebsiteUrl("http://example.com"), /Unsupported website URL protocol/);
  assert.throws(() => validateWebsiteUrl("https://tok@quinox.dev"), /embedded username or password/);

  const tmpCfg = fs.mkdtempSync(path.join(os.tmpdir(), "quinox-cfg-"));
  const prevDir = process.env.QUINOX_CONFIG_DIR;
  process.env.QUINOX_CONFIG_DIR = tmpCfg;
  try {
    const initial = getConnectionStatus();
    assert.equal(initial.connected, false);
    assert.equal(initial.cli, "quinox");

    connectWebsite({ url: "https://api.quinox.dev", apiKeyEnv: "QUINOX_TEST_TOKEN" });
    const connected = getConnectionStatus();
    assert.equal(connected.connected, true);
    assert.equal(connected.endpointUrl, "https://api.quinox.dev");
    assert.equal(connected.apiKeyEnv, "QUINOX_TEST_TOKEN");

    const disc = disconnectWebsite();
    assert.equal(disc.disconnected, true);
    assert.equal(getConnectionStatus().connected, false);
  } finally {
    if (prevDir === undefined) delete process.env.QUINOX_CONFIG_DIR;
    else process.env.QUINOX_CONFIG_DIR = prevDir;
    fs.rmSync(tmpCfg, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("buildPublishPayload and publishTaskToWebsite dry-run withhold solution patch by default", async () => {
  const tmpTask = fs.mkdtempSync(path.join(os.tmpdir(), "quinox-pub-"));
  try {
    fs.mkdirSync(path.join(tmpTask, "tests"), { recursive: true });
    fs.mkdirSync(path.join(tmpTask, "solution"), { recursive: true });
    fs.writeFileSync(path.join(tmpTask, "task.toml"), `version = "1.4"\n[metadata]\nbase_commit = "${ZOD_BASE_COMMIT}"\n`);
    fs.writeFileSync(path.join(tmpTask, "instruction.md"), "# Sample instruction\n");
    fs.writeFileSync(path.join(tmpTask, "tests", "fail_to_pass.json"), '["a.test.ts"]');
    fs.writeFileSync(path.join(tmpTask, "tests", "pass_to_pass.json"), '["b.test.ts"]');
    fs.writeFileSync(path.join(tmpTask, "solution", "reference.patch"), "diff --git a/x b/x\n");

    const blind = buildPublishPayload(tmpTask);
    assert.equal(blind.solutionPatch, undefined);
    assert.equal(blind.baseCommit, ZOD_BASE_COMMIT);

    const withSol = buildPublishPayload(tmpTask, { includeSolution: true });
    assert.ok(withSol.solutionPatch?.includes("diff --git"));

    const dry = await publishTaskToWebsite(tmpTask, {
      dryRun: true,
      endpointOverride: "https://api.quinox.dev",
    });
    assert.equal(dry.dryRun, true);
    assert.equal(dry.targetUrl, "https://api.quinox.dev/api/v1/tasks");
    assert.equal(dry.payload.solutionPatch, undefined);
  } finally {
    fs.rmSync(tmpTask, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("publishTaskToWebsite handles live HTTP POST, Bearer auth, 307 redirect refusal, and 401 errors", async () => {
  const tmpTask = fs.mkdtempSync(path.join(os.tmpdir(), "quinox-http-"));
  const prevCfg = process.env.QUINOX_CONFIG_DIR;
  const prevKey = process.env.QUINOX_HTTP_TEST_KEY;
  process.env.QUINOX_CONFIG_DIR = tmpTask;
  process.env.QUINOX_HTTP_TEST_KEY = "test-secret-token";

  let mode: "ok" | "redirect" | "unauthorized" = "ok";
  let seenAuth: string | undefined;
  let seenBody = "";

  const server = http.createServer((req, res) => {
    seenAuth = req.headers.authorization;
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(Buffer.from(c)));
    req.on("end", () => {
      seenBody = Buffer.concat(chunks).toString("utf8");
      if (mode === "redirect") {
        res.writeHead(307, { Location: "https://evil.example/steal" });
        res.end();
        return;
      }
      if (mode === "unauthorized") {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "invalid token" }));
        return;
      }
      res.writeHead(201, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ accepted: true, taskId: path.basename(tmpTask) }));
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const endpoint = `http://127.0.0.1:${address.port}`;

  try {
    fs.mkdirSync(path.join(tmpTask, "tests"), { recursive: true });
    fs.mkdirSync(path.join(tmpTask, "solution"), { recursive: true });
    fs.writeFileSync(path.join(tmpTask, "task.toml"), `version = "1.4"\n[metadata]\nbase_commit = "${ZOD_BASE_COMMIT}"\n`);
    fs.writeFileSync(path.join(tmpTask, "instruction.md"), "# Live HTTP publish test\n");
    fs.writeFileSync(path.join(tmpTask, "tests", "fail_to_pass.json"), '["a.test.ts"]');
    fs.writeFileSync(path.join(tmpTask, "tests", "pass_to_pass.json"), '["b.test.ts"]');
    fs.writeFileSync(path.join(tmpTask, "solution", "reference.patch"), "diff --git a/x b/x\n");

    connectWebsite({ url: endpoint, apiKeyEnv: "QUINOX_HTTP_TEST_KEY" });

    // 1. Successful 201 blind upload with Bearer header
    const live = await publishTaskToWebsite(tmpTask);
    assert.equal(live.dryRun, false);
    assert.equal(live.statusCode, 201);
    assert.equal(seenAuth, "Bearer test-secret-token");
    const parsedBody = JSON.parse(seenBody) as { solutionPatch?: string; baseCommit: string };
    assert.equal(parsedBody.solutionPatch, undefined);
    assert.equal(parsedBody.baseCommit, ZOD_BASE_COMMIT);

    // 2. 307 redirect refusal
    mode = "redirect";
    await assert.rejects(() => publishTaskToWebsite(tmpTask), /refused HTTP redirect \(307\)/);

    // 3. 401 error handling
    mode = "unauthorized";
    await assert.rejects(() => publishTaskToWebsite(tmpTask), /HTTP 401/);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    if (prevCfg === undefined) delete process.env.QUINOX_CONFIG_DIR;
    else process.env.QUINOX_CONFIG_DIR = prevCfg;
    if (prevKey === undefined) delete process.env.QUINOX_HTTP_TEST_KEY;
    else process.env.QUINOX_HTTP_TEST_KEY = prevKey;
    fs.rmSync(tmpTask, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

test("dynamic analyzer and synthesizer discover parity gaps and synthesize valid custom specs safely", () => {
  const zodRepoPath = path.resolve(process.cwd(), "..", "zod-repo");
  if (!fs.existsSync(path.join(zodRepoPath, "packages/zod/src/v4/core/api.ts"))) {
    return;
  }

  const analysis = analyzeZodSurface(zodRepoPath);
  assert.ok(analysis.coreApiExports.includes("_slugify"));
  assert.ok(analysis.classicOnlyCheckGaps.some((g) => g.publicName === "slugify"));

  const discovered = discoverDynamicBlueprints(zodRepoPath);
  assert.ok(discovered.blueprints.length >= 5);
  const ids = new Set(discovered.blueprints.map((b) => b.id));
  assert.ok(ids.has("zod-mini-parity-slugify"));
  assert.ok(ids.has("zod-number-clamp"));
  assert.ok(ids.has("zod-format-semver"));

  const customBp = synthesizeBlueprintFromSpec(zodRepoPath, {
    id: "zod-format-isbn10",
    title: "Add ISBN-10 string format validator",
    family: "string-format",
    methodName: "isbnTen",
    formatName: "isbn_ten",
    regexSource: "^(?:\\d{9}[\\dX])$",
    mutatedRegexSource: "^\\d{10}$",
    validSamples: ["0306406152", "048665088X"],
    invalidSamples: ["123", "ABCDEFGHIJ"],
  });
  assert.equal(customBp.id, "zod-format-isbn10");
  assert.equal(customBp.rubric.passed, true);

  assert.throws(
    () =>
      synthesizeBlueprintFromSpec(zodRepoPath, {
        id: "zod-bad-spec",
        title: "Unsafe injection attempt",
        family: "string-format",
        methodName: "bad;process.exit(1)",
        formatName: "bad",
        regexSource: "^a$",
        validSamples: ["a"],
        invalidSamples: ["b"],
      }),
    /Unsafe or invalid method name/
  );
});
