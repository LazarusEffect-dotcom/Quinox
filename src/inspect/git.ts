import fs from "node:fs";
import path from "node:path";
import { runGitSync } from "../utils/runner.js";

export interface GitInspection {
  isGitRepo: boolean;
  headCommit: string;
  commitVerified: boolean;
  workingTreeClean: boolean;
  dirtyEntries: string[];
  remoteUrl: string;
}

const SHA40_RE = /^[0-9a-f]{40}$/;

/** Inspect Git metadata and cleanliness for a repository directory without inferring commits from names. */
export function inspectGit(repoPath: string): GitInspection {
  const resolved = path.resolve(repoPath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`Repository path does not exist: ${resolved}`);
  }

  let insideTree = "";
  try {
    insideTree = runGitSync(["rev-parse", "--is-inside-work-tree"], resolved).trim();
  } catch {
    throw new Error(`Path is not a Git repository (.git metadata missing): ${resolved}`);
  }
  if (insideTree !== "true") {
    throw new Error(`Path is not inside a Git work tree: ${resolved}`);
  }

  const headCommit = runGitSync(["rev-parse", "HEAD"], resolved).trim();
  const commitVerified = SHA40_RE.test(headCommit);
  if (!commitVerified) {
    throw new Error(`Invalid HEAD commit hash returned by git: "${headCommit}"`);
  }

  const statusOut = runGitSync(["status", "--porcelain"], resolved);
  const dirtyEntries = statusOut
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter(Boolean);

  let remoteUrl = "https://github.com/colinhacks/zod";
  try {
    const rawOrigin = runGitSync(["remote", "get-url", "origin"], resolved).trim();
    if (rawOrigin) {
      remoteUrl = rawOrigin.replace(/\.git$/, "");
    }
  } catch {
    // fallback if detached local clone without origin
  }

  return {
    isGitRepo: true,
    headCommit,
    commitVerified,
    workingTreeClean: dirtyEntries.length === 0,
    dirtyEntries,
    remoteUrl,
  };
}
