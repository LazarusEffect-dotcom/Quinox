import path from "node:path";
import type { RepositoryDescriptor, RepositoryMap } from "../types.js";
import { writeJsonFile } from "../utils/fs.js";
import { inspectGit } from "./git.js";
import { enumerateZodSurfaces, readManifests } from "./manifests.js";

export interface InspectOptions {
  allowDirty?: boolean;
  outDir?: string;
}

export interface InspectResult {
  descriptor: RepositoryDescriptor;
  map: RepositoryMap;
  descriptorPath?: string;
  mapPath?: string;
}

/** Inspect the target Zod Git repository and optionally emit repository.json and repository-map.json. */
export function inspectRepository(repoPath: string, options: InspectOptions = {}): InspectResult {
  const resolved = path.resolve(repoPath);
  const git = inspectGit(resolved);
  if (!git.workingTreeClean && !options.allowDirty) {
    throw new Error(
      `Repository working tree is dirty (${git.dirtyEntries.length} modified/untracked items). Clean it or pass --allow-dirty.`
    );
  }

  const manifests = readManifests(resolved);
  const surfaces = enumerateZodSurfaces(resolved);

  const descriptor: RepositoryDescriptor = {
    repositoryUrl: git.remoteUrl,
    localPath: resolved,
    baseCommit: git.headCommit,
    commitVerified: git.commitVerified,
    workingTreeClean: git.workingTreeClean,
    packageName: manifests.zodPkg.name,
    packageVersion: manifests.zodPkg.version,
    nodeVersionRequired: manifests.nodeVersionRequired,
    nodeVersionActual: process.version,
    packageManager: manifests.packageManager,
    packageManagerVersion: manifests.packageManagerVersion,
    workspaces: Object.keys(manifests.workspaces).sort(),
    scripts: manifests.rootPkg.scripts ?? {},
    inspectedAt: new Date().toISOString(),
  };

  const map: RepositoryMap = {
    baseCommit: git.headCommit,
    workspaces: manifests.workspaces,
    zodSurfaces: surfaces.zodSurfaces,
    testFiles: surfaces.testFiles,
  };

  let descriptorPath: string | undefined;
  let mapPath: string | undefined;
  if (options.outDir) {
    const out = path.resolve(options.outDir);
    descriptorPath = path.join(out, "repository.json");
    mapPath = path.join(out, "repository-map.json");
    writeJsonFile(descriptorPath, descriptor);
    writeJsonFile(mapPath, map);
  }

  return { descriptor, map, descriptorPath, mapPath };
}
