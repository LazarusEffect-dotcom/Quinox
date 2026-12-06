import fs from "node:fs";
import path from "node:path";
import { ZOD_TASK_BLUEPRINTS } from "../catalog/zod-tasks.js";
import { discoverDynamicBlueprints } from "../dynamic/synthesizer.js";
import { inspectRepository } from "../inspect/repository.js";
import type { TaskBlueprint, TaskCandidate } from "../types.js";
import { readUtf8, writeJsonFile } from "../utils/fs.js";

/** Scan target source files in the checked-out repository to verify candidate symbols do not already exist upstream. */
export function verifyBlueprintAgainstRepo(
  repoPath: string,
  bp: TaskBlueprint,
  source: "curated" | "dynamic" = "curated"
): TaskCandidate {
  const missingSourcePaths: string[] = [];
  for (const rel of bp.sourcePaths) {
    if (!fs.existsSync(path.join(repoPath, rel))) {
      missingSourcePaths.push(rel);
    }
  }
  if (missingSourcePaths.length > 0) {
    throw new Error(`Candidate ${bp.id} references missing source paths: ${missingSourcePaths.join(", ")}`);
  }

  const missingTestPaths: string[] = [];
  for (const rel of bp.relatedTestPaths) {
    if (!fs.existsSync(path.join(repoPath, rel))) {
      missingTestPaths.push(rel);
    }
  }
  if (missingTestPaths.length > 0) {
    throw new Error(`Candidate ${bp.id} references missing test paths: ${missingTestPaths.join(", ")}`);
  }

  // Verify every FileEdit anchor exists verbatim in the checked-out base revision.
  for (const edit of bp.referenceEdits) {
    const content = readUtf8(path.join(repoPath, edit.filePath)).replace(/\r\n/g, "\n");
    const anchor = edit.anchor.replace(/\r\n/g, "\n");
    if (!content.includes(anchor)) {
      throw new Error(`Candidate ${bp.id} reference edit anchor not found in ${edit.filePath}`);
    }
  }

  const existingSymbolHits: string[] = [];
  for (const rel of bp.sourcePaths) {
    const content = readUtf8(path.join(repoPath, rel));
    for (const sym of bp.absentSymbolsToVerify) {
      if (content.includes(sym)) {
        existingSymbolHits.push(`${rel}:${sym}`);
      }
    }
  }

  const alreadyExistsInRepo = existingSymbolHits.length > 0;
  const approved = !alreadyExistsInRepo && bp.rubric.passed;

  return {
    id: bp.id,
    source,
    packageName: bp.packageName,
    title: bp.title,
    difficulty: bp.difficulty,
    category: "feature-development",
    targetSurface: bp.targetSurface,
    sourcePaths: bp.sourcePaths,
    relatedTestPaths: bp.relatedTestPaths,
    publicSurface: bp.publicSurface,
    behaviourToAdd: bp.behaviourToAdd,
    compatibilityRisks: bp.compatibilityRisks,
    alreadyExistsInRepo,
    existingSymbolHits,
    rubric: bp.rubric,
    approved,
  };
}

/** Plan and verify candidate tasks against a pinned Zod checkout, writing candidates.json if outDir is set. */
export function planCandidates(
  repoPath: string,
  options: {
    outDir?: string;
    allowDirty?: boolean;
    includeDynamic?: boolean;
    dynamicOnly?: boolean;
    limit?: number;
  } = {}
): { baseCommit: string; candidates: TaskCandidate[]; outPath?: string } {
  const { descriptor } = inspectRepository(repoPath, { allowDirty: options.allowDirty });
  const curatedCandidates = options.dynamicOnly
    ? []
    : ZOD_TASK_BLUEPRINTS.map((bp) => verifyBlueprintAgainstRepo(repoPath, bp, "curated"));
  const dynamicCandidates =
    options.dynamicOnly || options.includeDynamic
      ? discoverDynamicBlueprints(repoPath, { limit: options.limit }).blueprints.map((bp) =>
          verifyBlueprintAgainstRepo(repoPath, bp, "dynamic")
        )
      : [];
  const candidates = [...curatedCandidates, ...dynamicCandidates];

  let outPath: string | undefined;
  if (options.outDir) {
    outPath = path.join(path.resolve(options.outDir), "candidates.json");
    writeJsonFile(outPath, {
      repositoryUrl: descriptor.repositoryUrl,
      baseCommit: descriptor.baseCommit,
      packageVersion: descriptor.packageVersion,
      generatedAt: new Date().toISOString(),
      totalCandidates: candidates.length,
      approvedCount: candidates.filter((c) => c.approved).length,
      candidates,
    });
  }

  return { baseCommit: descriptor.baseCommit, candidates, outPath };
}
