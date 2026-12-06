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
      removeSingleWorktree(resolvedRepo, wt);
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

/** Safely remove a single Git worktree inside the managed worktrees root. */
export function removeSingleWorktree(repoPath: string, worktreePath: string): void {
  const resolvedRepo = path.resolve(repoPath);
  const resolvedWt = path.resolve(worktreePath);
  try {
    runGitSync(["worktree", "remove", "--force", resolvedWt], resolvedRepo);
  } catch {
    fs.rmSync(resolvedWt, { recursive: true, force: true });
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
      removeSingleWorktree(resolvedRepo, wt);
    }
  }
  if (fs.existsSync(taskWorktreeDir)) {
    fs.rmSync(taskWorktreeDir, { recursive: true, force: true });
  }
}
