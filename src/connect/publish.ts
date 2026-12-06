import fs from "node:fs";
import path from "node:path";
import { parseMetadataBaseCommit, validateTestManifestArray } from "../harbor/validator.js";
import type { TaskValidationReport } from "../types.js";
import { readUtf8 } from "../utils/fs.js";
import { readConnectionConfig, validateWebsiteUrl } from "./config.js";

export interface QuinoxPublishPayload {
  schema: "quinox.task.v1";
  taskId: string;
  baseCommit: string;
  taskToml: string;
  instructionMd: string;
  tests: {
    failToPass: string[];
    passToPass: string[];
  };
  validationReport: TaskValidationReport | null;
  solutionPatch?: string;
}

export interface PublishTaskResult {
  dryRun: boolean;
  targetUrl: string;
  statusCode?: number;
  responseBody?: unknown;
  payload: QuinoxPublishPayload;
}

/** Build a website-ready task payload from a Harbor 0.25.x task directory (omits solution patch by default). */
export function buildPublishPayload(
  taskDir: string,
  options: { includeSolution?: boolean } = {}
): QuinoxPublishPayload {
  const resolved = path.resolve(taskDir);
  const tomlPath = path.join(resolved, "task.toml");
  const instrPath = path.join(resolved, "instruction.md");
  const f2pPath = path.join(resolved, "tests", "fail_to_pass.json");
  const p2pPath = path.join(resolved, "tests", "pass_to_pass.json");

  for (const required of [tomlPath, instrPath, f2pPath, p2pPath]) {
    if (!fs.existsSync(required)) {
      throw new Error(`Cannot publish task: missing required file ${required}`);
    }
  }

  const taskToml = readUtf8(tomlPath);
  const baseCommit = parseMetadataBaseCommit(taskToml);
  if (!baseCommit) {
    throw new Error(`Cannot publish task: task.toml [metadata] missing valid 40-char base_commit`);
  }

  const failToPass = validateTestManifestArray(JSON.parse(readUtf8(f2pPath)), "tests/fail_to_pass.json");
  const passToPass = validateTestManifestArray(JSON.parse(readUtf8(p2pPath)), "tests/pass_to_pass.json");

  const reportPath = path.join(resolved, "validation", "report.json");
  const validationReport = fs.existsSync(reportPath)
    ? (JSON.parse(readUtf8(reportPath)) as TaskValidationReport)
    : null;

  const payload: QuinoxPublishPayload = {
    schema: "quinox.task.v1",
    taskId: path.basename(resolved),
    baseCommit,
    taskToml,
    instructionMd: readUtf8(instrPath),
    tests: { failToPass, passToPass },
    validationReport,
  };

  if (options.includeSolution) {
    const patchPath = path.join(resolved, "solution", "reference.patch");
    if (!fs.existsSync(patchPath)) {
      throw new Error(`Cannot include solution: missing ${patchPath}`);
    }
    payload.solutionPatch = readUtf8(patchPath);
  }

  return payload;
}

/** Publish a Harbor 0.25.x task package to a connected Quinox website endpoint (or dry-run locally). */
export async function publishTaskToWebsite(
  taskDir: string,
  options: {
    dryRun?: boolean;
    includeSolution?: boolean;
    endpointOverride?: string;
    timeoutMs?: number;
  } = {}
): Promise<PublishTaskResult> {
  const cfg = readConnectionConfig();
  const baseUrl = options.endpointOverride
    ? validateWebsiteUrl(options.endpointOverride)
    : cfg?.endpointUrl;

  if (!baseUrl) {
    throw new Error(
      'No Quinox website configured. Run "quinox connect --url https://your-quinox-site" or pass --url.'
    );
  }

  const targetUrl = `${baseUrl}/api/v1/tasks`;
  const payload = buildPublishPayload(taskDir, { includeSolution: options.includeSolution });

  if (options.dryRun) {
    return {
      dryRun: true,
      targetUrl,
      payload,
    };
  }

  const apiKeyEnv = cfg?.apiKeyEnv ?? "QUINOX_API_KEY";
  const token = process.env[apiKeyEnv]?.trim();
  if (!token) {
    throw new Error(
      `Missing API token in environment variable "${apiKeyEnv}". Set ${apiKeyEnv} or pass --dry-run to preview the payload.`
    );
  }

  const response = await fetch(targetUrl, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "quinox-cli/1.0.0",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(options.timeoutMs ?? 30_000),
  });

  if (response.status >= 300 && response.status < 400) {
    throw new Error(
      `Website publish refused HTTP redirect (${response.status}) from "${targetUrl}" to prevent leaking task data over untrusted hops.`
    );
  }

  const text = await response.text();
  let responseBody: unknown = text;
  try {
    responseBody = text ? JSON.parse(text) : null;
  } catch {
    // preserve plain text response
  }

  if (!response.ok) {
    throw new Error(
      `Website publish failed with HTTP ${response.status}: ${typeof responseBody === "string" ? responseBody : JSON.stringify(responseBody)}`
    );
  }

  return {
    dryRun: false,
    targetUrl,
    statusCode: response.status,
    responseBody,
    payload,
  };
}
