import fs from "node:fs";
import path from "node:path";
import { listFilesSorted, readUtf8 } from "../utils/fs.js";

export interface RootPackageManifest {
  name?: string;
  packageManager?: string;
  workspaces?: string[];
  scripts?: Record<string, string>;
}

export interface ZodPackageManifest {
  name: string;
  version: string;
}

export interface WorkspaceEntry {
  name: string;
  path: string;
  version?: string;
}

function readJson<T>(filePath: string): T {
  return JSON.parse(readUtf8(filePath)) as T;
}

/** Parse root package.json, packages/zod/package.json, .nvmrc, and enumerate workspace packages. */
export function readManifests(repoPath: string): {
  rootPkg: RootPackageManifest;
  zodPkg: ZodPackageManifest;
  nodeVersionRequired: string;
  packageManager: string;
  packageManagerVersion: string;
  workspaces: Record<string, WorkspaceEntry>;
  hasAgentsMd: boolean;
} {
  const rootPkgPath = path.join(repoPath, "package.json");
  if (!fs.existsSync(rootPkgPath)) {
    throw new Error(`Missing root package.json in ${repoPath}`);
  }
  const rootPkg = readJson<RootPackageManifest>(rootPkgPath);

  const zodPkgPath = path.join(repoPath, "packages", "zod", "package.json");
  if (!fs.existsSync(zodPkgPath)) {
    throw new Error(`Missing packages/zod/package.json in ${repoPath}`);
  }
  const zodPkg = readJson<ZodPackageManifest>(zodPkgPath);

  const nvmrcPath = path.join(repoPath, ".nvmrc");
  const nodeVersionRequired = fs.existsSync(nvmrcPath) ? readUtf8(nvmrcPath).trim() : "unknown";

  const pmRaw = rootPkg.packageManager ?? "unknown@unknown";
  const [packageManager = "unknown", packageManagerVersion = "unknown"] = pmRaw.split("@");

  const workspaces: Record<string, WorkspaceEntry> = {};
  const packagesDir = path.join(repoPath, "packages");
  if (fs.existsSync(packagesDir)) {
    for (const entry of fs.readdirSync(packagesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const pkgFile = path.join(packagesDir, entry.name, "package.json");
      if (!fs.existsSync(pkgFile)) continue;
      const pkg = readJson<{ name?: string; version?: string }>(pkgFile);
      const key = entry.name;
      workspaces[key] = {
        name: pkg.name ?? key,
        path: `packages/${key}`,
        version: pkg.version,
      };
    }
  }

  return {
    rootPkg,
    zodPkg,
    nodeVersionRequired,
    packageManager,
    packageManagerVersion,
    workspaces,
    hasAgentsMd: fs.existsSync(path.join(repoPath, "AGENTS.md")),
  };
}

/** Enumerate Zod source files and test files grouped by v3 / v4 surfaces. */
export function enumerateZodSurfaces(repoPath: string): {
  zodSurfaces: {
    v3: string[];
    v4Core: string[];
    v4Classic: string[];
    v4Mini: string[];
    locales: string[];
  };
  testFiles: {
    v3: string[];
    v4Core: string[];
    v4Classic: string[];
    v4Mini: string[];
    other: string[];
  };
} {
  const zodSrcDir = path.join(repoPath, "packages", "zod", "src");
  const allSrc = listFilesSorted(zodSrcDir).map((rel) => `packages/zod/src/${rel}`);

  const isTest = (p: string) => p.endsWith(".test.ts");
  const nonTests = allSrc.filter((p) => !isTest(p));
  const tests = allSrc.filter((p) => isTest(p));

  const otherTests = listFilesSorted(path.join(repoPath, "packages"))
    .filter((rel) => rel.endsWith(".test.ts") && !rel.startsWith("zod/src/"))
    .map((rel) => `packages/${rel}`);

  return {
    zodSurfaces: {
      v3: nonTests.filter((p) => p.startsWith("packages/zod/src/v3/")),
      v4Core: nonTests.filter((p) => p.startsWith("packages/zod/src/v4/core/")),
      v4Classic: nonTests.filter((p) => p.startsWith("packages/zod/src/v4/classic/")),
      v4Mini: nonTests.filter((p) => p.startsWith("packages/zod/src/v4/mini/")),
      locales: nonTests.filter((p) => p.includes("/locales/")),
    },
    testFiles: {
      v3: tests.filter((p) => p.startsWith("packages/zod/src/v3/")),
      v4Core: tests.filter((p) => p.startsWith("packages/zod/src/v4/core/")),
      v4Classic: tests.filter((p) => p.startsWith("packages/zod/src/v4/classic/")),
      v4Mini: tests.filter((p) => p.startsWith("packages/zod/src/v4/mini/")),
      other: otherTests,
    },
  };
}
