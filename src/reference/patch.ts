import fs from "node:fs";
import path from "node:path";
import type { FileEdit, PatchHygieneResult } from "../types.js";
import { assertWithinRoot, readUtf8, writeLfFile } from "../utils/fs.js";
import { runGitSync, runGitSyncRaw } from "../utils/runner.js";

/** Apply deterministic FileEdit operations to a worktree directory. */
export function applyFileEdits(worktreePath: string, edits: FileEdit[]): void {
  for (const edit of edits) {
    const targetPath = assertWithinRoot(worktreePath, edit.filePath);
    const original = readUtf8(targetPath);
    const usesCrlf = original.includes("\r\n");
    const normOriginal = original.replace(/\r\n/g, "\n");
    const normAnchor = edit.anchor.replace(/\r\n/g, "\n");
    const normContent = edit.content.replace(/\r\n/g, "\n");

    const idx = normOriginal.indexOf(normAnchor);
    if (idx === -1) {
      throw new Error(`Anchor not found in ${edit.filePath}: ${normAnchor.slice(0, 80)}`);
    }
    const secondIdx = normOriginal.indexOf(normAnchor, idx + normAnchor.length);
    if (secondIdx !== -1) {
      throw new Error(`Anchor matched multiple times in ${edit.filePath}: ${normAnchor.slice(0, 80)}`);
    }

    let updated: string;
    if (edit.mode === "replace") {
      updated = normOriginal.slice(0, idx) + normContent + normOriginal.slice(idx + normAnchor.length);
    } else if (edit.mode === "insertAfter") {
      updated = normOriginal.slice(0, idx + normAnchor.length) + normContent + normOriginal.slice(idx + normAnchor.length);
    } else {
      updated = normOriginal.slice(0, idx) + normContent + normOriginal.slice(idx);
    }

    if (usesCrlf) {
      updated = updated.replace(/\n/g, "\r\n");
    }
    if (usesCrlf) {
      fs.writeFileSync(targetPath, updated, { encoding: "utf8" });
    } else {
      writeLfFile(targetPath, updated);
    }
  }
}

/** Generate a clean unified git diff from a modified worktree against baseCommit. */
export function captureGitPatch(worktreePath: string): string {
  const diff = runGitSyncRaw(["diff", "--no-color", "--binary"], worktreePath).replace(/\r\n/g, "\n");
  if (!diff.trim()) {
    throw new Error(`No changes detected in worktree: ${worktreePath}`);
  }
  return diff.endsWith("\n") ? diff : `${diff}\n`;
}

/** Validate patch hygiene: no version bumps, lockfiles, release workflows, or non-source churn, and check clean apply. */
export function validatePatchHygiene(patchContent: string, baseWorktreePath?: string): PatchHygieneResult {
  const violations: string[] = [];
  const changedFiles: string[] = [];

  const lines = patchContent.replace(/\r\n/g, "\n").split("\n");
  let currentFile = "";
  for (const line of lines) {
    if (line.startsWith("diff --git ")) {
      const match = /^diff --git a\/(.+?) b\/(.+)$/.exec(line);
      if (match?.[2]) {
        currentFile = match[2];
        changedFiles.push(currentFile);
        if (currentFile === "pnpm-lock.yaml" || currentFile === "package-lock.json" || currentFile === "yarn.lock") {
          violations.push(`Disallowed lockfile modification: ${currentFile}`);
        }
        if (currentFile.startsWith(".github/workflows/")) {
          violations.push(`Disallowed workflow modification: ${currentFile}`);
        }
        if (currentFile.endsWith("/package.json") || currentFile === "package.json") {
          violations.push(`Disallowed package.json modification: ${currentFile}`);
        }
        if (!currentFile.startsWith("packages/zod/src/")) {
          violations.push(`Edit outside packages/zod/src/: ${currentFile}`);
        }
      }
    } else if (currentFile.endsWith("package.json") && /^[+-]\s*"version"\s*:/.test(line)) {
      violations.push(`Version bump detected in ${currentFile}`);
    }
  }

  if (changedFiles.length === 0) {
    violations.push("Patch contains zero changed files.");
  }

  if (baseWorktreePath) {
    const tmpPatch = path.join(baseWorktreePath, ".tmp-hygiene-check.patch");
    try {
      writeLfFile(tmpPatch, patchContent);
      runGitSync(["apply", "--check", tmpPatch], baseWorktreePath);
    } catch (err) {
      violations.push(`Patch failed git apply --check: ${(err as Error).message}`);
    } finally {
      try {
        fs.rmSync(tmpPatch, { force: true });
      } catch {
        // ignore cleanup
      }
    }
  }

  return {
    valid: violations.length === 0,
    changedFiles,
    violations,
  };
}
