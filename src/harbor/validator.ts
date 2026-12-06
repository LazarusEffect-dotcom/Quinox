import fs from "node:fs";
import path from "node:path";
import type { SpecValidationResult } from "../types.js";
import { hasCrlf, readUtf8 } from "../utils/fs.js";
import { runCommand } from "../utils/runner.js";

/** Parse and validate a SWE-bench test manifest JSON array (must be non-empty array of non-empty strings). */
export function validateTestManifestArray(parsed: unknown, label: string): string[] {
  if (
    !Array.isArray(parsed) ||
    parsed.length === 0 ||
    !parsed.every((x): x is string => typeof x === "string" && x.trim().length > 0)
  ) {
    throw new Error(`${label} must be a non-empty array of non-empty test file path strings`);
  }
  return parsed;
}

/** Extract `base_commit` from the `[metadata]` section of `task.toml`, ignoring comments. */
export function parseMetadataBaseCommit(tomlText: string): string | undefined {
  let inMetadata = false;
  for (const rawLine of tomlText.split(/\r?\n/)) {
    const stripped = rawLine.replace(/#.*$/, "").trim();
    if (!stripped) continue;
    if (stripped.startsWith("[")) {
      const headerMatch = /^\[\s*([^\]]+?)\s*\]$/.exec(stripped);
      inMetadata = headerMatch?.[1] === "metadata";
      continue;
    }
    if (inMetadata) {
      const m = /^base_commit\s*=\s*"([0-9a-f]{40})"$/.exec(stripped);
      if (m?.[1]) return m[1];
    }
  }
  return undefined;
}

/** Perform static + Harbor CLI lint validation on a Harbor 0.25.x task directory. */
export async function validateHarborTaskSpec(taskDir: string): Promise<SpecValidationResult> {
  const resolved = path.resolve(taskDir);
  const errors: string[] = [];
  const warnings: string[] = [];

  const requiredFiles = [
    "task.toml",
    "instruction.md",
    "environment/Dockerfile",
    "solution/solve.sh",
    "solution/reference.patch",
    "tests/test.sh",
    "tests/fail_to_pass.json",
    "tests/pass_to_pass.json",
  ];

  for (const rel of requiredFiles) {
    const p = path.join(resolved, rel);
    if (!fs.existsSync(p)) {
      errors.push(`Missing required file: ${rel}`);
    }
  }

  let baseCommit: string | undefined;
  const tomlPath = path.join(resolved, "task.toml");
  if (fs.existsSync(tomlPath)) {
    const tomlText = readUtf8(tomlPath);
    baseCommit = parseMetadataBaseCommit(tomlText);
    if (!baseCommit) {
      errors.push("task.toml [metadata] missing 40-character hex base_commit");
    }
  }

  // Enforce LF line endings on shell scripts so Linux Docker containers execute them cleanly
  for (const shRel of ["solution/solve.sh", "tests/test.sh"]) {
    const shPath = path.join(resolved, shRel);
    if (fs.existsSync(shPath) && hasCrlf(shPath)) {
      errors.push(`Shell script contains CRLF line endings: ${shRel}`);
    }
  }

  // Ensure instruction.md does not leak solution or test internals
  const instrPath = path.join(resolved, "instruction.md");
  if (fs.existsSync(instrPath)) {
    const instr = readUtf8(instrPath);
    if (instr.trim().length < 100) {
      errors.push("instruction.md is too short (< 100 chars)");
    }
    if (instr.includes("/solution/reference.patch") || instr.includes("diff --git")) {
      errors.push("instruction.md leaks solution patch contents");
    }
  }

  // Ensure Dockerfile does not leak solution or test files into agent image
  const dockerfilePath = path.join(resolved, "environment", "Dockerfile");
  if (fs.existsSync(dockerfilePath)) {
    const df = readUtf8(dockerfilePath);
    if (df.includes("/solution") || df.includes("/tests")) {
      errors.push("environment/Dockerfile must not copy or reference /solution or /tests");
    }
  }

  // Validate SWE-bench test JSON manifests
  for (const jsonRel of ["tests/fail_to_pass.json", "tests/pass_to_pass.json"]) {
    const jp = path.join(resolved, jsonRel);
    if (fs.existsSync(jp)) {
      try {
        validateTestManifestArray(JSON.parse(readUtf8(jp)), jsonRel);
      } catch (err) {
        errors.push((err as Error).message);
      }
    }
  }

  // Run official harbor lint (ignoring shared-verifier since coding tasks modify /workspace in-place)
  const lintRun = await runCommand({
    name: "harbor-lint",
    command: ["harbor", "lint", "--ignore", "shared-verifier", "--json", resolved],
    cwd: resolved,
    timeoutMs: 30_000,
  });

  if (lintRun.evidence.exitCode !== 0) {
    let parsedFindings = false;
    if (lintRun.stdout.trim()) {
      try {
        const findings = JSON.parse(lintRun.stdout) as Array<{ rule: string; message: string }>;
        if (Array.isArray(findings) && findings.length > 0) {
          parsedFindings = true;
          for (const f of findings) {
            errors.push(`harbor lint [${f.rule}]: ${f.message}`);
          }
        }
      } catch {
        // fall through to error below
      }
    }
    if (!parsedFindings) {
      errors.push(
        `harbor lint failed (exit ${lintRun.evidence.exitCode}): ${(lintRun.stderr || lintRun.stdout).trim() || "unknown error"}`
      );
    }
  }

  return {
    taskDir: resolved,
    valid: errors.length === 0,
    errors,
    warnings,
    baseCommit,
    harborLintExitCode: lintRun.evidence.exitCode,
    harborLintOutput: lintRun.stdout.trim() || lintRun.stderr.trim(),
  };
}
