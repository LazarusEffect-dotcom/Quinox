import fs from "node:fs";
import path from "node:path";

/** Ensure parent directory exists and write UTF-8 text normalized to LF (\n). */
export function writeLfFile(filePath: string, content: string): void {
  const normalized = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const finalContent = normalized.endsWith("\n") ? normalized : `${normalized}\n`;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, finalContent, { encoding: "utf8" });
}

/** Read UTF-8 text file. */
export function readUtf8(filePath: string): string {
  return fs.readFileSync(filePath, { encoding: "utf8" });
}

/** Write deterministically formatted JSON with trailing LF. */
export function writeJsonFile(filePath: string, data: unknown): void {
  writeLfFile(filePath, JSON.stringify(data, null, 2));
}

/** Check if a path stays within an expected root directory (prevents traversal). */
export function assertWithinRoot(rootDir: string, targetPath: string): string {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(rootDir, targetPath);
  const rel = path.relative(resolvedRoot, resolvedTarget);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error(`Path escapes root "${resolvedRoot}": "${targetPath}"`);
  }
  return resolvedTarget;
}

/** List all regular files recursively, returning POSIX relative paths sorted deterministically. */
export function listFilesSorted(dirPath: string, baseDir = dirPath): string[] {
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "dist") continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesSorted(full, baseDir));
    } else if (entry.isFile()) {
      results.push(path.relative(baseDir, full).split(path.sep).join("/"));
    }
  }
  return results.sort();
}

/** Copy a directory recursively using Node built-ins. */
export function copyDirSync(srcDir: string, destDir: string): void {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const src = path.join(srcDir, entry.name);
    const dest = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(src, dest);
    } else if (entry.isFile()) {
      fs.copyFileSync(src, dest);
    }
  }
}

/** Check whether a file contains CRLF sequences. */
export function hasCrlf(filePath: string): boolean {
  const buf = fs.readFileSync(filePath);
  for (let i = 0; i < buf.length - 1; i++) {
    if (buf[i] === 0x0d && buf[i + 1] === 0x0a) return true;
  }
  return false;
}
