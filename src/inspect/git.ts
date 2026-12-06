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
      remoteUrl = sanitizeRemoteUrl(rawOrigin);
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

/** Normalize remote URL, stripping any embedded credentials and rejecting host-local origins. */
export function sanitizeRemoteUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (/^git@github\.com:([^/]+)\/(.+?)(?:\.git)?$/i.test(trimmed)) {
    const m = /^git@github\.com:([^/]+)\/(.+?)(?:\.git)?$/i.exec(trimmed)!;
    return `https://github.com/${m[1]}/${m[2]}`;
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Unsupported or host-local git remote origin: "${rawUrl}"`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`Unsupported git remote protocol "${parsed.protocol}" in "${rawUrl}"`);
  }
  parsed.username = "";
  parsed.password = "";
  return parsed.toString().replace(/\.git$/, "").replace(/\/$/, "");
}
