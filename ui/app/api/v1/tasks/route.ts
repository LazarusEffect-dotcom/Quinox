import { NextRequest, NextResponse } from "next/server";
import {
  addPublishedTask,
  clearPublishedTasks,
  listPublishedTasks,
} from "@/lib/published-store";

const TASK_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}$/;
const SHA_PATTERN = /^[0-9a-f]{40}$/i;

export async function GET() {
  const tasks = listPublishedTasks();
  return NextResponse.json(
    {
      schema: "quinox.task-list.v1",
      storageMode: "in-memory-dev",
      note: "Local development receiver for `quinox publish`. Records reset when the Next.js server restarts.",
      count: tasks.length,
      tasks,
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization") ?? "";
  const tokenMatch = /^Bearer\s+(.+)$/i.exec(authHeader.trim());

  if (!tokenMatch || !tokenMatch[1]?.trim()) {
    return NextResponse.json(
      {
        error: "Unauthorized",
        message:
          "Missing or invalid Authorization header. Expected `Authorization: Bearer <token>` (configured via QUINOX_API_KEY).",
      },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Body must be a JSON object.");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON",
        message: "Request body must be a valid JSON object matching schema `quinox.task.v1`.",
      },
      { status: 400 }
    );
  }

  const errors: string[] = [];

  if (body.schema !== "quinox.task.v1") {
    errors.push('Field `schema` must equal `"quinox.task.v1"`.');
  }

  if (typeof body.taskId !== "string" || !TASK_ID_PATTERN.test(body.taskId)) {
    errors.push(
      "Field `taskId` must be a lowercase slug (2–64 chars, letters, digits, hyphens)."
    );
  }

  if (typeof body.baseCommit !== "string" || !SHA_PATTERN.test(body.baseCommit)) {
    errors.push("Field `baseCommit` must be a 40-character hexadecimal Git commit SHA.");
  }

  if (typeof body.taskToml !== "string" || !body.taskToml.trim()) {
    errors.push("Field `taskToml` must be a non-empty string.");
  }

  if (typeof body.instructionMd !== "string" || !body.instructionMd.trim()) {
    errors.push("Field `instructionMd` must be a non-empty string.");
  }

  const tests = body.tests as
    | { failToPass?: unknown; passToPass?: unknown }
    | undefined;
  const failToPass = Array.isArray(tests?.failToPass) ? tests.failToPass : null;
  const passToPass = Array.isArray(tests?.passToPass) ? tests.passToPass : null;

  if (!failToPass || !passToPass) {
    errors.push("Field `tests` must include `failToPass` and `passToPass` arrays.");
  }

  if (errors.length > 0) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: errors,
      },
      { status: 422 }
    );
  }

  const blindMode =
    typeof body.solutionPatch !== "string" || body.solutionPatch.trim().length === 0;

  const report =
    body.validationReport && typeof body.validationReport === "object"
      ? (body.validationReport as Record<string, unknown>)
      : null;

  const record = addPublishedTask({
    schema: "quinox.task.v1",
    taskId: body.taskId as string,
    baseCommit: body.baseCommit as string,
    blindMode,
    failToPassCount: failToPass!.length,
    passToPassCount: passToPass!.length,
    hasValidationReport: report !== null,
    overallStatus:
      typeof report?.overallStatus === "string" ? report.overallStatus : "submitted",
    nopReward: typeof report?.nopReward === "number" ? report.nopReward : undefined,
    oracleReward:
      typeof report?.oracleReward === "number" ? report.oracleReward : undefined,
    mutationReward:
      typeof report?.mutationReward === "number" ? report.mutationReward : undefined,
    instructionPreview: (body.instructionMd as string).trim().slice(0, 180),
  });

  return NextResponse.json(
    {
      ok: true,
      storageMode: "in-memory-dev",
      record,
    },
    { status: 201 }
  );
}

export async function DELETE() {
  const cleared = clearPublishedTasks();
  return NextResponse.json(
    {
      ok: true,
      cleared,
    },
    { status: 200 }
  );
}
