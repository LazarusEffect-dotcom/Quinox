import fs from "node:fs";
import path from "node:path";
import { applyFileEdits, captureGitPatch } from "../reference/patch.js";
import { cleanupWorktrees, prepareWorktrees } from "../reference/worktree.js";
import type { HarborRunOutcome, TaskBlueprint } from "../types.js";
import { copyDirSync, writeLfFile } from "../utils/fs.js";
import { executeHarborCheck } from "./checker.js";

/**
 * Create a disposable copy of the Harbor task with a semantically broken reference patch
 * (applying both referenceEdits and mutationEdits in an isolated worktree), run `harbor run -a oracle`,
 * and verify the feature tests catch the injected defect (reward < 1.0).
 */
export async function runMutationControl(options: {
  taskDir: string;
  repoPath: string;
  baseCommit: string;
  blueprint: TaskBlueprint;
  outDir: string;
}): Promise<HarborRunOutcome & { mutationDescription: string }> {
  const { taskDir, repoPath, baseCommit, blueprint, outDir } = options;
  const resolvedRepo = path.resolve(repoPath);
  const worktreesRoot = path.join(outDir, ".mutation-worktrees");
  const disposableTaskDir = path.join(outDir, ".mutated-task");

  fs.rmSync(disposableTaskDir, { recursive: true, force: true });
  copyDirSync(taskDir, disposableTaskDir);

  const prepared = prepareWorktrees(resolvedRepo, baseCommit, worktreesRoot, blueprint.id);

  try {
    applyFileEdits(prepared.mutationWorktree, blueprint.referenceEdits);
    applyFileEdits(prepared.mutationWorktree, blueprint.mutationEdits);
    const mutatedPatch = captureGitPatch(prepared.mutationWorktree);
    writeLfFile(path.join(disposableTaskDir, "solution", "reference.patch"), mutatedPatch);

    const outcome = await executeHarborCheck({
      taskDir: disposableTaskDir,
      agent: "oracle",
      modeLabel: "mutation",
      outDir,
    });

    return {
      ...outcome,
      mutationDescription: blueprint.mutationDescription,
    };
  } finally {
    cleanupWorktrees(resolvedRepo, worktreesRoot, blueprint.id);
    for (const dir of [worktreesRoot, disposableTaskDir]) {
      try {
        fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 });
      } catch (err) {
        process.stderr.write(`Warning: could not remove temporary dir ${dir}: ${(err as Error).message}\n`);
      }
    }
  }
}
