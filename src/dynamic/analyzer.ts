import fs from "node:fs";
import path from "node:path";
import { readUtf8 } from "../utils/fs.js";

export interface ExportAliasEntry {
  coreName: string;
  publicName: string;
  isType: boolean;
  rawLine: string;
}

export interface ZodRepoSurfaceAnalysis {
  repoPath: string;
  coreApiExports: string[];
  coreRegexExports: string[];
  classicCheckAliases: ExportAliasEntry[];
  miniCheckAliases: ExportAliasEntry[];
  classicOnlyCheckGaps: ExportAliasEntry[];
  miniOnlyCheckGaps: ExportAliasEntry[];
  classicStringMethods: string[];
  classicNumberMethods: string[];
  classicFormatHelpers: string[];
  miniFormatHelpers: string[];
  anchors: {
    coreApiStringOverwriteTail: string;
    coreApiOverwriteTail: string;
    coreRegexesTail: string;
    classicChecksLastAliasLine: string;
    miniChecksLastAliasLine: string;
    classicStringInterfaceMethodTail: string;
    classicStringDerivedMethodTail: string;
    classicNumberInterfaceMethodTail: string;
    classicNumberDerivedMethodTail: string;
    classicFormatHelperTail: string;
    miniFormatHelperTail: string;
  };
}

function readNormalized(repoPath: string, relPath: string): string {
  const fullPath = path.join(repoPath, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Expected Zod source file not found: ${relPath}`);
  }
  return readUtf8(fullPath).replace(/\r\n/g, "\n");
}

function assertUniqueMatch(source: string, anchor: string, label: string): string {
  const first = source.indexOf(anchor);
  if (first === -1) {
    throw new Error(`Dynamic analyzer could not locate anchor "${label}"`);
  }
  if (source.indexOf(anchor, first + anchor.length) !== -1) {
    throw new Error(`Dynamic analyzer anchor "${label}" matched multiple times`);
  }
  return anchor;
}

function parseCheckAliases(source: string): ExportAliasEntry[] {
  const exportMatch = /export\s*\{([\s\S]*?)\}\s*from\s*["']\.\.\/core\/index\.js["'];/.exec(source);
  if (!exportMatch?.[1]) {
    throw new Error("Could not parse re-export block from checks.ts");
  }
  const entries: ExportAliasEntry[] = [];
  for (const line of exportMatch[1].split("\n")) {
    const match = /^\s*(type\s+)?([A-Za-z0-9_$]+)\s+as\s+([A-Za-z0-9_$]+)\s*,?\s*$/.exec(line);
    if (match) {
      entries.push({
        isType: Boolean(match[1]),
        coreName: match[2]!,
        publicName: match[3]!,
        rawLine: line,
      });
    }
  }
  return entries;
}

function sliceDelimitedBlock(source: string, startMarker: string, endMarker: string, label: string): string {
  const start = source.indexOf(startMarker);
  if (start === -1) {
    throw new Error(`Could not find start of block "${label}"`);
  }
  const end = source.indexOf(endMarker, start);
  if (end === -1) {
    throw new Error(`Could not find end of block "${label}"`);
  }
  return source.slice(start, end + endMarker.length);
}

function extractMethodNames(block: string): string[] {
  const names = new Set<string>();
  const regex = /^\s+([a-zA-Z0-9_]+)\s*\(/gm;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(block)) !== null) {
    if (m[1]) names.add(m[1]);
  }
  return [...names].sort();
}

function findLastValueAliasLine(source: string, aliases: ExportAliasEntry[], label: string): string {
  const valueAliases = aliases.filter((a) => !a.isType);
  for (let i = valueAliases.length - 1; i >= 0; i--) {
    const line = valueAliases[i]!.rawLine;
    if (line.trimEnd().endsWith(",") && source.indexOf(line) === source.lastIndexOf(line)) {
      return line;
    }
  }
  throw new Error(`Could not find unique trailing value alias line for ${label}`);
}

/**
 * Inspect a live `colinhacks/zod` checkout to discover API surfaces, parity gaps,
 * and verbatim AST/source edit anchors without relying on hardcoded line numbers.
 */
export function analyzeZodSurface(repoPath: string): ZodRepoSurfaceAnalysis {
  const resolvedRepo = path.resolve(repoPath);
  const coreApi = readNormalized(resolvedRepo, "packages/zod/src/v4/core/api.ts");
  const coreRegexes = readNormalized(resolvedRepo, "packages/zod/src/v4/core/regexes.ts");
  const classicChecks = readNormalized(resolvedRepo, "packages/zod/src/v4/classic/checks.ts");
  const miniChecks = readNormalized(resolvedRepo, "packages/zod/src/v4/mini/checks.ts");
  const classicSchemas = readNormalized(resolvedRepo, "packages/zod/src/v4/classic/schemas.ts");
  const miniSchemas = readNormalized(resolvedRepo, "packages/zod/src/v4/mini/schemas.ts");

  // 1. Core API exports & overwrite anchors
  const coreApiSet = new Set<string>();
  const coreApiFnRegex = /^export function (_[A-Za-z0-9_]+)\b/gm;
  let match: RegExpExecArray | null;
  while ((match = coreApiFnRegex.exec(coreApi)) !== null) {
    if (match[1]) coreApiSet.add(match[1]);
  }

  const overwriteMatch = /export function _overwrite<[\s\S]*?\n\}/.exec(coreApi);
  if (!overwriteMatch?.[0]) {
    throw new Error("Could not locate _overwrite helper in core/api.ts");
  }
  const coreApiOverwriteTail = assertUniqueMatch(coreApi, overwriteMatch[0], "coreApiOverwriteTail");

  const stringOverwriteMatches = [
    ...coreApi.matchAll(/export function _[A-Za-z0-9_]+\([^)]*\):\s*checks\.\$ZodCheckOverwrite<string>\s*\{[\s\S]*?\n\}/g),
  ];
  const lastStringOverwrite = stringOverwriteMatches[stringOverwriteMatches.length - 1]?.[0];
  if (!lastStringOverwrite) {
    throw new Error("Could not locate string overwrite helpers in core/api.ts");
  }
  const coreApiStringOverwriteTail = assertUniqueMatch(coreApi, lastStringOverwrite, "coreApiStringOverwriteTail");

  // 2. Core regexes exports & anchor
  const coreRegexSet = new Set<string>();
  const coreRegexRegex = /^export (?:const|function) ([A-Za-z0-9_]+)\b/gm;
  while ((match = coreRegexRegex.exec(coreRegexes)) !== null) {
    if (match[1]) coreRegexSet.add(match[1]);
  }
  const hexRegexMatch = /export const hex:\s*RegExp\s*=[^\n]+;/.exec(coreRegexes);
  const allConstRegexMatches = [...coreRegexes.matchAll(/^export const [A-Za-z0-9_]+:\s*RegExp\s*=[^\n]+;/gm)];
  const rawRegexAnchor = hexRegexMatch?.[0] ?? allConstRegexMatches[allConstRegexMatches.length - 1]?.[0];
  if (!rawRegexAnchor) {
    throw new Error("Could not locate regex anchor in core/regexes.ts");
  }
  const coreRegexesTail = assertUniqueMatch(coreRegexes, rawRegexAnchor, "coreRegexesTail");

  // 3. Classic vs Mini check alias parity diff
  const classicCheckAliases = parseCheckAliases(classicChecks);
  const miniCheckAliases = parseCheckAliases(miniChecks);
  const miniCoreSet = new Set(miniCheckAliases.filter((a) => !a.isType).map((a) => a.coreName));
  const miniPublicSet = new Set(miniCheckAliases.filter((a) => !a.isType).map((a) => a.publicName));
  const classicCoreSet = new Set(classicCheckAliases.filter((a) => !a.isType).map((a) => a.coreName));
  const classicPublicSet = new Set(classicCheckAliases.filter((a) => !a.isType).map((a) => a.publicName));

  const classicOnlyCheckGaps = classicCheckAliases.filter(
    (entry) => !entry.isType && !miniCoreSet.has(entry.coreName) && !miniPublicSet.has(entry.publicName)
  );
  const miniOnlyCheckGaps = miniCheckAliases.filter(
    (entry) => !entry.isType && !classicCoreSet.has(entry.coreName) && !classicPublicSet.has(entry.publicName)
  );

  const classicChecksLastAliasLine = findLastValueAliasLine(classicChecks, classicCheckAliases, "classic/checks.ts");
  const miniChecksLastAliasLine = findLastValueAliasLine(miniChecks, miniCheckAliases, "mini/checks.ts");

  // 4. Classic ZodString interface & derived implementation anchors
  const zodStringInterface = sliceDelimitedBlock(
    classicSchemas,
    "export interface _ZodString<",
    "\n}",
    "classic _ZodString interface"
  );
  const classicStringMethods = extractMethodNames(zodStringInterface);
  const stringInterfaceLines = zodStringInterface.split("\n");
  const rawStringIfaceTail = stringInterfaceLines.slice(-2).join("\n");
  const classicStringInterfaceMethodTail = assertUniqueMatch(
    classicSchemas,
    rawStringIfaceTail,
    "classicStringInterfaceMethodTail"
  );

  const zodStringImpl = sliceDelimitedBlock(
    classicSchemas,
    "export const _ZodString:",
    "\n    }\n  )\n);",
    "classic _ZodString impl"
  );
  const stringDerivedMatches = [...zodStringImpl.matchAll(/      [a-zA-Z0-9_]+\([^)]*\) \{\n[\s\S]*?\n      \},/g)];
  const lastStringDerived = stringDerivedMatches[stringDerivedMatches.length - 1]?.[0];
  if (!lastStringDerived) {
    throw new Error("Could not locate derived string method anchor in classic/schemas.ts");
  }
  const classicStringDerivedMethodTail = assertUniqueMatch(
    classicSchemas,
    `${lastStringDerived}\n    }\n  )\n);`,
    "classicStringDerivedMethodTail"
  );

  // 5. Classic ZodNumber interface & derived implementation anchors
  const zodNumberInterface = sliceDelimitedBlock(
    classicSchemas,
    "export interface _ZodNumber<",
    "\n}",
    "classic _ZodNumber interface"
  );
  const classicNumberMethods = extractMethodNames(zodNumberInterface);
  const numIfaceMethodMatches = [...zodNumberInterface.matchAll(/^  [a-zA-Z0-9_]+\([^)]*\): this;$/gm)];
  const lastNumIfaceMethod = numIfaceMethodMatches[numIfaceMethodMatches.length - 1]?.[0];
  if (!lastNumIfaceMethod) {
    throw new Error("Could not locate _ZodNumber method anchor in classic/schemas.ts");
  }
  const classicNumberInterfaceMethodTail = assertUniqueMatch(
    classicSchemas,
    lastNumIfaceMethod,
    "classicNumberInterfaceMethodTail"
  );

  const zodNumberImpl = sliceDelimitedBlock(
    classicSchemas,
    "export const ZodNumber:",
    "\n    }\n  )\n);",
    "classic ZodNumber impl"
  );
  const numDerivedMatches = [...zodNumberImpl.matchAll(/      [a-zA-Z0-9_]+\([^)]*\) \{\n[\s\S]*?\n      \},/g)];
  const lastNumDerived = numDerivedMatches[numDerivedMatches.length - 1]?.[0];
  if (!lastNumDerived) {
    throw new Error("Could not locate ZodNumber derived method anchor in classic/schemas.ts");
  }
  const classicNumberDerivedMethodTail = assertUniqueMatch(
    classicSchemas,
    `${lastNumDerived}\n    }\n  )\n);`,
    "classicNumberDerivedMethodTail"
  );

  // 6. Classic & Mini custom string format helpers
  const classicFormatHelpers = [
    ...classicSchemas.matchAll(/export function ([a-zA-Z0-9_]+)\([^)]*\):\s*ZodCustomStringFormat</g),
  ].map((m) => m[1]!);
  const classicFormatBlocks = [
    ...classicSchemas.matchAll(/export function [a-zA-Z0-9_]+\([^)]*\):\s*ZodCustomStringFormat<[^>]+>\s*\{[\s\S]*?\n\}/g),
  ];
  const lastClassicFormatBlock = classicFormatBlocks[classicFormatBlocks.length - 1]?.[0];
  if (!lastClassicFormatBlock) {
    throw new Error("Could not locate ZodCustomStringFormat helper anchor in classic/schemas.ts");
  }
  const classicFormatHelperTail = assertUniqueMatch(
    classicSchemas,
    lastClassicFormatBlock,
    "classicFormatHelperTail"
  );

  const miniFormatHelpers = [
    ...miniSchemas.matchAll(/export function ([a-zA-Z0-9_]+)\([^)]*\):\s*ZodMiniCustomStringFormat</g),
  ].map((m) => m[1]!);
  const miniFormatBlocks = [
    ...miniSchemas.matchAll(/export function [a-zA-Z0-9_]+\([^)]*\):\s*ZodMiniCustomStringFormat<[^>]+>\s*\{[\s\S]*?\n\}/g),
  ];
  const lastMiniFormatBlock = miniFormatBlocks[miniFormatBlocks.length - 1]?.[0];
  if (!lastMiniFormatBlock) {
    throw new Error("Could not locate ZodMiniCustomStringFormat helper anchor in mini/schemas.ts");
  }
  const miniFormatHelperTail = assertUniqueMatch(miniSchemas, lastMiniFormatBlock, "miniFormatHelperTail");

  return {
    repoPath: resolvedRepo,
    coreApiExports: [...coreApiSet].sort(),
    coreRegexExports: [...coreRegexSet].sort(),
    classicCheckAliases,
    miniCheckAliases,
    classicOnlyCheckGaps,
    miniOnlyCheckGaps,
    classicStringMethods,
    classicNumberMethods,
    classicFormatHelpers,
    miniFormatHelpers,
    anchors: {
      coreApiStringOverwriteTail,
      coreApiOverwriteTail,
      coreRegexesTail,
      classicChecksLastAliasLine,
      miniChecksLastAliasLine,
      classicStringInterfaceMethodTail,
      classicStringDerivedMethodTail,
      classicNumberInterfaceMethodTail,
      classicNumberDerivedMethodTail,
      classicFormatHelperTail,
      miniFormatHelperTail,
    },
  };
}
