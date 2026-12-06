import fs from "node:fs";
import path from "node:path";
import { runGitSync } from "../utils/runner.js";

export interface PreparedWorktrees {
  baseCommit: string;
  baseWorktree: string;
  referenceWorktree: string;
  mutationWorktree: string;
}

/** Create isolated detached Git worktrees at baseCommit for base, reference, and negative-control runs. */
export function prepareWorktrees(
  repoPath: string,
  baseCommit: string,
  worktreesRoot: string,
  taskId: string
): PreparedWorktrees {
  const resolvedRepo = path.resolve(repoPath);
  const taskWorktreeDir = path.resolve(worktreesRoot, taskId);
  fs.mkdirSync(taskWorktreeDir, { recursive: true });

  const baseWorktree = path.join(taskWorktreeDir, "base");
  const referenceWorktree = path.join(taskWorktreeDir, "reference");
  const mutationWorktree = path.join(taskWorktreeDir, "mutation");

  for (const wt of [baseWorktree, referenceWorktree, mutationWorktree]) {
    if (fs.existsSync(wt)) {
      removeSingleWorktree(resolvedRepo, wt, taskWorktreeDir);
    }
    runGitSync(["worktree", "add", "--detach", wt, baseCommit], resolvedRepo);
  }

  return {
    baseCommit,
    baseWorktree,
    referenceWorktree,
    mutationWorktree,
  };
}

/** Safely remove a single Git worktree inside the managed worktrees root without clobbering unrelated directories. */
export function removeSingleWorktree(repoPath: string, worktreePath: string, expectedParentDir?: string): void {
  const resolvedRepo = path.resolve(repoPath);
  const resolvedWt = path.resolve(worktreePath);
  try {
    runGitSync(["worktree", "remove", "--force", resolvedWt], resolvedRepo);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isUnregistered = /not a working tree|is not a valid|does not exist/i.test(msg);
    const baseName = path.basename(resolvedWt);
    const managedName = baseName === "base" || baseName === "reference" || baseName === "mutation";
    const withinManagedParent =
      expectedParentDir !== undefined &&
      !path.relative(path.resolve(expectedParentDir), resolvedWt).startsWith("..");

    if (!isUnregistered || !managedName || !withinManagedParent) {
      throw err;
    }
    // Only delete leftover unregistered stub directories created inside the managed task worktree dir
    if (fs.existsSync(resolvedWt) && fs.readdirSync(resolvedWt).length === 0) {
      fs.rmSync(resolvedWt, { recursive: true, force: true });
    } else {
      throw err;
    }
    try {
      runGitSync(["worktree", "prune"], resolvedRepo);
    } catch {
      // ignore prune error if already clean
    }
  }
}

/** Clean up all worktrees created for a task. */
export function cleanupWorktrees(repoPath: string, worktreesRoot: string, taskId: string): void {
  const resolvedRepo = path.resolve(repoPath);
  const taskWorktreeDir = path.resolve(worktreesRoot, taskId);
  for (const name of ["base", "reference", "mutation"]) {
    const wt = path.join(taskWorktreeDir, name);
    if (fs.existsSync(wt)) {
      removeSingleWorktree(resolvedRepo, wt, taskWorktreeDir);
    }
  }
  if (fs.existsSync(taskWorktreeDir) && fs.readdirSync(taskWorktreeDir).length === 0) {
    fs.rmSync(taskWorktreeDir, { recursive: true, force: true });
  }
}
