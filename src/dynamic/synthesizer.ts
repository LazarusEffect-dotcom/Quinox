import fs from "node:fs";
import path from "node:path";
import { ZOD_TASK_BLUEPRINTS } from "../catalog/zod-tasks.js";
import { scoreRubric } from "../planning/rubric.js";
import type { FileEdit, TaskBlueprint, TaskCandidate } from "../types.js";
import { readUtf8 } from "../utils/fs.js";
import { analyzeZodSurface, type ExportAliasEntry, type ZodRepoSurfaceAnalysis } from "./analyzer.js";

export type DynamicFeatureFamily = "surface-parity" | "number-overwrite" | "string-format" | "string-overwrite";

export interface CustomDynamicSpec {
  id: string;
  title: string;
  description?: string;
  difficulty?: "small" | "medium" | "large";
  family: "string-overwrite" | "number-overwrite" | "string-format";
  methodName: string;
  // String format parameters
  formatName?: string;
  regexSource?: string;
  regexFlags?: string;
  mutatedRegexSource?: string;
  validSamples?: string[];
  invalidSamples?: unknown[];
  // String overwrite declarative parameters
  normalizeForm?: "NFC" | "NFD" | "NFKC" | "NFKD";
  stripPattern?: string;
  stripFlags?: string;
  replacement?: string;
  trim?: boolean;
  caseTransform?: "lower" | "upper";
  mutatedReplacement?: string;
  stringCases?: Array<{ input: string; expected: string }>;
  // Number overwrite declarative parameters
  numberMode?: "clamp" | "round";
  numberCases?: Array<{ input: number; args: number[]; expected: number }>;
  instructionDetails?: string;
}

export interface DiscoveredOpportunity {
  id: string;
  family: DynamicFeatureFamily;
  title: string;
  methodName: string;
  surface: TaskCandidate["targetSurface"];
  alreadyExistsInRepo: boolean;
  reason: string;
}

const SAFE_TASK_ID_RE = /^[a-z][a-z0-9-]{2,63}$/;
const SAFE_METHOD_NAME_RE = /^[a-z][a-zA-Z0-9]{1,39}$/;
const SAFE_FORMAT_NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;
const SAFE_REGEX_FLAGS_RE = /^[iu]*$/;
const SAFE_OVERWRITE_FLAGS_RE = /^[giu]*$/;

function assertSafeTaskId(id: string): string {
  if (!SAFE_TASK_ID_RE.test(id)) {
    throw new Error(`Unsafe or invalid task id "${id}" (expected ${SAFE_TASK_ID_RE.source})`);
  }
  return id;
}

function assertSafeMethodName(name: string): string {
  if (!SAFE_METHOD_NAME_RE.test(name)) {
    throw new Error(`Unsafe or invalid method name "${name}" (expected ${SAFE_METHOD_NAME_RE.source})`);
  }
  return name;
}

function assertSafeFormatName(name: string): string {
  if (!SAFE_FORMAT_NAME_RE.test(name)) {
    throw new Error(`Unsafe or invalid format name "${name}" (expected ${SAFE_FORMAT_NAME_RE.source})`);
  }
  return name;
}

function assertSafeRegex(source: string, flags: string, allowedFlags: RegExp, label: string): void {
  if (!source || source.length > 2048 || /[\r\n]/.test(source)) {
    throw new Error(`Invalid regex source for ${label}`);
  }
  if (!allowedFlags.test(flags)) {
    throw new Error(`Unsupported regex flags "${flags}" for ${label}`);
  }
  try {
    new RegExp(source, flags);
  } catch (err) {
    throw new Error(`Invalid regular expression for ${label}: ${(err as Error).message}`);
  }
}

function insertBeforeAnchorTail(fullTail: string, closingSuffix: string, inserted: string): string {
  if (!fullTail.endsWith(closingSuffix)) {
    throw new Error(`Analyzer anchor does not end with expected suffix`);
  }
  const head = fullTail.slice(0, fullTail.length - closingSuffix.length);
  return `${head}\n${inserted}${closingSuffix}`;
}

function buildSurfaceParityBlueprint(analysis: ZodRepoSurfaceAnalysis, gap: ExportAliasEntry): TaskBlueprint {
  const alias = assertSafeMethodName(gap.publicName);
  const coreFn = gap.coreName;
  const taskId = assertSafeTaskId(`zod-mini-parity-${alias.toLowerCase().replace(/[^a-z0-9]/g, "-")}`);

  const isSlugify = alias === "slugify";
  const altCore = "_trim";

  const referenceEdits: FileEdit[] = [
    {
      filePath: "packages/zod/src/v4/mini/checks.ts",
      mode: "insertAfter",
      anchor: analysis.anchors.miniChecksLastAliasLine,
      content: `\n  ${coreFn} as ${alias},`,
    },
  ];

  const mutationEdits: FileEdit[] = [
    {
      filePath: "packages/zod/src/v4/mini/checks.ts",
      mode: "replace",
      anchor: `  ${coreFn} as ${alias},`,
      content: `  ${altCore} as ${alias},`,
    },
  ];

  const featureTestRepoPath = `packages/zod/src/v4/mini/tests/parity-${alias}.test.ts`;
  const featureTestContent = isSlugify
    ? `import { expect, test } from "vitest";
import * as z from "zod/v4";
import * as zm from "zod/v4-mini";

test("zod/v4-mini exports ${alias} check with classic parity", () => {
  const miniSchema = zm.string().check(zm.${alias}());
  const classicSchema = z.string().${alias}();

  const samples = [
    "  Hello, World! 2026  ",
    "Multiple---Dashes & Symbols!!",
    "UPPER_CASE and spaces",
    "already-slugged",
    "",
  ];

  for (const sample of samples) {
    expect(miniSchema.parse(sample)).toBe(classicSchema.parse(sample));
  }
  expect(miniSchema.parse("  Hello, World! 2026  ")).toBe("hello-world-2026");
});

test("zm.${alias}() composes with length checks, rejects non-strings, and compiles", () => {
  const schema = zm.string().check(zm.${alias}(), zm.minLength(3), zm.maxLength(20));
  expect(schema.parse("  Quinox CLI  ")).toBe("quinox-cli");
  expect(schema.safeParse("  ab  ").success).toBe(false);
  expect(schema.safeParse(123).success).toBe(false);

  const compiled = zm.compile(zm.string().check(zm.${alias}()));
  expect(compiled.parse("  Compiled Slug! ")).toBe("compiled-slug");
});
`
    : `import { expect, test } from "vitest";
import * as zm from "zod/v4-mini";

test("zod/v4-mini exports ${alias} check matching core ${coreFn}", () => {
  expect(typeof (zm as Record<string, unknown>)[${JSON.stringify(alias)}]).toBe("function");
});
`;

  return {
    id: taskId,
    packageName: `innodata-zod/${taskId}`,
    title: `Expose missing ${alias}() check in zod/v4-mini for surface parity with classic`,
    description: `Auto-discovered parity gap: \`classic/checks.ts\` exports \`${coreFn} as ${alias}\`, but \`mini/checks.ts\` omits it. Export \`zm.${alias}\` cleanly in \`zod/v4-mini\`.`,
    difficulty: "small",
    targetSurface: "v4 mini",
    keywords: ["zod", "typescript", "mini", "parity", alias],
    sourcePaths: ["packages/zod/src/v4/mini/checks.ts", "packages/zod/src/v4/core/api.ts"],
    relatedTestPaths: ["packages/zod/src/v4/mini/tests/checks.test.ts", "packages/zod/src/v4/classic/tests/string.test.ts"],
    publicSurface: [`mini ${alias} (alias of core.${coreFn})`],
    behaviourToAdd: `Re-export \`${coreFn} as ${alias}\` from \`packages/zod/src/v4/mini/checks.ts\` so \`zod/v4-mini\` exposes \`z.${alias}()\` via \`mini/external.ts\` with identical behavior to \`zod/v4\` classic.`,
    compatibilityRisks: [
      "Must re-export the existing core check helper without altering classic or core signatures.",
      "Must compose cleanly with mini length/format checks and `compile()` mode.",
    ],
    absentSymbolsToVerify: [`as ${alias},`],
    featureTestRepoPath,
    featureTestContent,
    failToPassTests: [featureTestRepoPath],
    passToPassTests: [
      "packages/zod/src/v4/mini/tests/checks.test.ts",
      "packages/zod/src/v4/classic/tests/string.test.ts",
    ],
    referenceEdits,
    mutationDescription: `Aliases ${alias} to ${altCore} instead of ${coreFn} in mini/checks.ts`,
    mutationEdits,
    instructionMarkdown: `# Task: Expose \`${alias}\` Check in \`zod/v4-mini\` (Surface Parity)

## Problem Statement
\`packages/zod/src/v4/classic/checks.ts\` exposes \`${coreFn} as ${alias}\`, while \`packages/zod/src/v4/mini/checks.ts\` is missing this export.

## Requirements
1. Export \`${alias}\` (backed by \`core.${coreFn}\`) from \`packages/zod/src/v4/mini/checks.ts\` so consumers importing from \`zod/v4-mini\` / \`zod/mini\` can call \`z.string().check(z.${alias}())\`.
2. Ensure \`z.${alias}()\` produces identical runtime behavior to \`classic\`'s \`.${alias}()\`, composes with \`minLength\`/\`maxLength\`, rejects non-strings normally, and works with \`compile()\`.
3. Do not modify existing exports or break existing Zod tests.

## Verification Scope
- \`npm\` / \`nub run build\` must succeed with zero TypeScript errors.
- Existing tests in \`mini/tests/checks.test.ts\` and \`classic/tests/string.test.ts\` must remain passing.
`,
    rubric: scoreRubric({
      clarity: 2,
      scope: 2,
      testability: 2,
      repositoryFit: 2,
      regressionRisk: 2,
      reproducibility: 2,
      notes: "Live-discovered parity gap between classic/checks.ts and mini/checks.ts.",
    }),
  };
}

interface NumberOverwriteSynthesisInput {
  id: string;
  title: string;
  description: string;
  difficulty: "small" | "medium" | "large";
  methodName: string;
  mode: "clamp" | "round";
  customCases?: Array<{ input: number; args: number[]; expected: number }>;
  instructionDetails?: string;
}

function buildNumberOverwriteBlueprint(
  analysis: ZodRepoSurfaceAnalysis,
  input: NumberOverwriteSynthesisInput
): TaskBlueprint {
  const id = assertSafeTaskId(input.id);
  const method = assertSafeMethodName(input.methodName);
  const coreFn = `_${method}`;
  const isClamp = input.mode === "clamp";

  const coreImpl = isClamp
    ? `export function ${coreFn}(min: number, max: number): checks.$ZodCheckOverwrite<number> {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
    throw new RangeError(\`Invalid ${method} bounds [\${min}, \${max}]\`);
  }
  return _overwrite((input) => {
    const clamped = input < min ? min : input > max ? max : input;
    return Object.is(clamped, -0) ? 0 : clamped;
  });
}`
    : `export function ${coreFn}(decimals = 0): checks.$ZodCheckOverwrite<number> {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 12) {
    throw new RangeError(\`Invalid ${method} decimals: \${decimals}\`);
  }
  const factor = 10 ** decimals;
  return _overwrite((input) => {
    const rounded = Math.round((input + Number.EPSILON) * factor) / factor;
    return Object.is(rounded, -0) ? 0 : rounded;
  });
}`;

  const coreMutationBody = isClamp
    ? `export function ${coreFn}(min: number, max: number): checks.$ZodCheckOverwrite<number> {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
    throw new RangeError(\`Invalid ${method} bounds [\${min}, \${max}]\`);
  }
  return _overwrite((input) => {
    if (Number.isNaN(min)) return input;
    return input > max ? max : input;
  });
}`
    : `export function ${coreFn}(decimals = 0): checks.$ZodCheckOverwrite<number> {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 12) {
    throw new RangeError(\`Invalid ${method} decimals: \${decimals}\`);
  }
  return _overwrite((input) => {
    if (decimals < 0) return input;
    return Math.trunc(input);
  });
}`;

  const ifaceSignature = isClamp
    ? `  ${method}(min: number, max: number): this;`
    : `  ${method}(decimals?: number): this;`;

  const derivedImpl = isClamp
    ? `      ${method}(min, max) {
        return this.check(checks.${method}(min, max));
      },`
    : `      ${method}(decimals) {
        return this.check(checks.${method}(decimals));
      },`;

  const referenceEdits: FileEdit[] = [
    {
      filePath: "packages/zod/src/v4/core/api.ts",
      mode: "insertAfter",
      anchor: analysis.anchors.coreApiStringOverwriteTail,
      content: `\n\n// ${method}\n// @__NO_SIDE_EFFECTS__\n${coreImpl}`,
    },
    {
      filePath: "packages/zod/src/v4/classic/checks.ts",
      mode: "insertAfter",
      anchor: analysis.anchors.classicChecksLastAliasLine,
      content: `\n  ${coreFn} as ${method},`,
    },
    {
      filePath: "packages/zod/src/v4/mini/checks.ts",
      mode: "insertAfter",
      anchor: analysis.anchors.miniChecksLastAliasLine,
      content: `\n  ${coreFn} as ${method},`,
    },
    {
      filePath: "packages/zod/src/v4/classic/schemas.ts",
      mode: "insertAfter",
      anchor: analysis.anchors.classicNumberInterfaceMethodTail,
      content: `\n${ifaceSignature}`,
    },
    {
      filePath: "packages/zod/src/v4/classic/schemas.ts",
      mode: "replace",
      anchor: analysis.anchors.classicNumberDerivedMethodTail,
      content: insertBeforeAnchorTail(analysis.anchors.classicNumberDerivedMethodTail, "\n    }\n  )\n);", derivedImpl),
    },
  ];

  const mutationEdits: FileEdit[] = [
    {
      filePath: "packages/zod/src/v4/core/api.ts",
      mode: "replace",
      anchor: coreImpl,
      content: coreMutationBody,
    },
  ];

  const featureTestRepoPath = `packages/zod/src/v4/classic/tests/number-${method}.test.ts`;
  const extraCasesBlock =
    input.customCases && input.customCases.length > 0
      ? `
test("custom ${method} verification cases", () => {
  const cases = ${JSON.stringify(input.customCases)};
  for (const c of cases) {
    const fn = z.number() as unknown as Record<string, (...a: number[]) => z.ZodNumber>;
    const res = fn[${JSON.stringify(method)}]!(...c.args).parse(c.input);
    expect(res).toBe(c.expected);
  }
});
`
      : "";

  const featureTestContent = isClamp
    ? `import { expect, test } from "vitest";
import * as z from "zod/v4";
import * as zm from "zod/v4-mini";

test("classic ZodNumber.${method}(min, max) clamps values and normalizes -0", () => {
  const schema = z.number().${method}(0, 10);
  expect(schema.parse(-5)).toBe(0);
  expect(schema.parse(0)).toBe(0);
  expect(Object.is(schema.parse(-0), 0)).toBe(true);
  expect(schema.parse(4.5)).toBe(4.5);
  expect(schema.parse(25)).toBe(10);

  const neg = z.number().${method}(-10, -2);
  expect(neg.parse(-20)).toBe(-10);
  expect(neg.parse(3)).toBe(-2);
});

test("${method}() composes with validation checks, mini, and compile()", () => {
  const chained = z.number().${method}(0, 10).max(8).int();
  expect(chained.parse(5)).toBe(5);
  expect(chained.safeParse(12).success).toBe(false);
  expect(chained.safeParse("5").success).toBe(false);

  const miniSchema = zm.number().check(zm.${method}(1, 5));
  expect(miniSchema.parse(-3)).toBe(1);
  expect(miniSchema.parse(99)).toBe(5);

  const compiled = z.compile(z.number().${method}(0, 100));
  expect(compiled.parse(-1)).toBe(0);
  expect(compiled.parse(150)).toBe(100);
});

test("${method}() throws RangeError on invalid bounds", () => {
  expect(() => z.number().${method}(10, 5)).toThrow(RangeError);
  expect(() => z.number().${method}(Number.NaN, 5)).toThrow(RangeError);
  expect(() => z.number().${method}(0, Number.POSITIVE_INFINITY)).toThrow(RangeError);
});
${extraCasesBlock}`
    : `import { expect, test } from "vitest";
import * as z from "zod/v4";
import * as zm from "zod/v4-mini";

test("classic ZodNumber.${method}(decimals) rounds numbers and normalizes -0", () => {
  const intRound = z.number().${method}();
  expect(intRound.parse(3.6)).toBe(4);
  expect(intRound.parse(3.4)).toBe(3);
  expect(Object.is(intRound.parse(-0.2), 0)).toBe(true);

  const twoDecimals = z.number().${method}(2);
  expect(twoDecimals.parse(1.005)).toBe(1.01);
  expect(twoDecimals.parse(12.344)).toBe(12.34);
});

test("${method}() composes with numeric checks, mini, and compile()", () => {
  const chained = z.number().${method}(1).max(10);
  expect(chained.parse(9.94)).toBe(9.9);
  expect(chained.safeParse(10.4).success).toBe(false);
  expect(chained.safeParse("3.14").success).toBe(false);

  const miniSchema = zm.number().check(zm.${method}(1));
  expect(miniSchema.parse(2.36)).toBe(2.4);

  const compiled = z.compile(z.number().${method}(2));
  expect(compiled.parse(4.567)).toBe(4.57);
});

test("${method}() rejects invalid decimal counts", () => {
  expect(() => z.number().${method}(-1)).toThrow(RangeError);
  expect(() => z.number().${method}(1.5)).toThrow(RangeError);
});
${extraCasesBlock}`;

  return {
    id,
    packageName: `innodata-zod/${id}`,
    title: input.title,
    description: input.description,
    difficulty: input.difficulty,
    targetSurface: "v4 core + classic + mini",
    keywords: ["zod", "typescript", "number", "overwrite", method],
    sourcePaths: [
      "packages/zod/src/v4/core/api.ts",
      "packages/zod/src/v4/classic/checks.ts",
      "packages/zod/src/v4/classic/schemas.ts",
      "packages/zod/src/v4/mini/checks.ts",
    ],
    relatedTestPaths: ["packages/zod/src/v4/classic/tests/number.test.ts", "packages/zod/src/v4/mini/tests/checks.test.ts"],
    publicSurface: [`core.${coreFn}`, `classic z.${method}`, `classic ZodNumber.prototype.${method}`, `mini z.${method}`],
    behaviourToAdd: input.description,
    compatibilityRisks: [
      "Must validate arguments eagerly at schema/check construction time and throw RangeError on invalid bounds.",
      "Must normalize -0 results to +0 and run cleanly under z.compile().",
    ],
    absentSymbolsToVerify: [`function ${coreFn}(`, `${method}(`],
    featureTestRepoPath,
    featureTestContent,
    failToPassTests: [featureTestRepoPath],
    passToPassTests: [
      "packages/zod/src/v4/classic/tests/number.test.ts",
      "packages/zod/src/v4/mini/tests/checks.test.ts",
    ],
    referenceEdits,
    mutationDescription: isClamp
      ? `Skips lower-bound clamping and -0 normalization in ${coreFn}`
      : `Truncates instead of decimal rounding in ${coreFn}`,
    mutationEdits,
    instructionMarkdown: `# Task: ${input.title}

## Overview
${input.description}
${input.instructionDetails ? `\n${input.instructionDetails}\n` : ""}
## Requirements
1. Implement \`${coreFn}\` in \`packages/zod/src/v4/core/api.ts\` returning \`checks.$ZodCheckOverwrite<number>\`.
2. Export \`${coreFn} as ${method}\` in both \`packages/zod/src/v4/classic/checks.ts\` and \`packages/zod/src/v4/mini/checks.ts\`.
3. Add \`.${method}(...)\` to \`_ZodNumber\` and \`ZodNumber\` in \`packages/zod/src/v4/classic/schemas.ts\`.
4. Normalize \`-0\` output to \`0\`, throw \`RangeError\` on invalid configuration parameters, preserve composition with downstream numeric checks (\`.max()\`, \`.int()\`) and \`z.compile()\`.
`,
    rubric: scoreRubric({
      clarity: 2,
      scope: 2,
      testability: 2,
      repositoryFit: 2,
      regressionRisk: 2,
      reproducibility: 2,
      notes: "Synthesized numeric overwrite check spanning core + classic + mini.",
    }),
  };
}

interface StringFormatSynthesisInput {
  id: string;
  title: string;
  description: string;
  difficulty: "small" | "medium" | "large";
  methodName: string;
  formatName: string;
  regexSource: string;
  regexFlags: string;
  mutatedRegexSource: string;
  validSamples: string[];
  invalidSamples: unknown[];
  instructionDetails?: string;
}

function buildStringFormatBlueprint(
  analysis: ZodRepoSurfaceAnalysis,
  input: StringFormatSynthesisInput
): TaskBlueprint {
  const id = assertSafeTaskId(input.id);
  const method = assertSafeMethodName(input.methodName);
  const formatName = assertSafeFormatName(input.formatName);
  const regexFlags = input.regexFlags;
  assertSafeRegex(input.regexSource, regexFlags, SAFE_REGEX_FLAGS_RE, `${id}.regexSource`);
  assertSafeRegex(input.mutatedRegexSource, regexFlags, SAFE_REGEX_FLAGS_RE, `${id}.mutatedRegexSource`);

  const regexDecl = `export const ${method}: RegExp = new RegExp(${JSON.stringify(input.regexSource)}, ${JSON.stringify(regexFlags)});`;
  const mutatedRegexDecl = `export const ${method}: RegExp = new RegExp(${JSON.stringify(input.mutatedRegexSource)}, ${JSON.stringify(regexFlags)});`;

  const classicHelper = `export function ${method}(_params?: string | core.$ZodStringFormatParams): ZodCustomStringFormat<${JSON.stringify(formatName)}> {
  return core._stringFormat(ZodCustomStringFormat, ${JSON.stringify(formatName)}, regexes.${method}, _params) as any;
}`;

  const miniHelper = `export function ${method}(_params?: string | core.$ZodStringFormatParams): ZodMiniCustomStringFormat<${JSON.stringify(formatName)}> {
  return core._stringFormat(ZodMiniCustomStringFormat, ${JSON.stringify(formatName)}, regexes.${method}, _params) as any;
}`;

  const referenceEdits: FileEdit[] = [
    {
      filePath: "packages/zod/src/v4/core/regexes.ts",
      mode: "insertAfter",
      anchor: analysis.anchors.coreRegexesTail,
      content: `\n${regexDecl}`,
    },
    {
      filePath: "packages/zod/src/v4/classic/schemas.ts",
      mode: "insertAfter",
      anchor: analysis.anchors.classicFormatHelperTail,
      content: `\n\n${classicHelper}`,
    },
    {
      filePath: "packages/zod/src/v4/mini/schemas.ts",
      mode: "insertAfter",
      anchor: analysis.anchors.miniFormatHelperTail,
      content: `\n\n// @__NO_SIDE_EFFECTS__\n${miniHelper}`,
    },
  ];

  const mutationEdits: FileEdit[] = [
    {
      filePath: "packages/zod/src/v4/core/regexes.ts",
      mode: "replace",
      anchor: regexDecl,
      content: mutatedRegexDecl,
    },
  ];

  const featureTestRepoPath = `packages/zod/src/v4/classic/tests/format-${method}.test.ts`;
  const featureTestContent = `import { expect, test } from "vitest";
import * as z from "zod/v4";
import * as zm from "zod/v4-mini";

const VALID_SAMPLES = ${JSON.stringify(input.validSamples, null, 2)};
const INVALID_SAMPLES = ${JSON.stringify(input.invalidSamples, null, 2)};

test("z.${method}() validates valid and invalid ${formatName} inputs", () => {
  const schema = z.${method}();
  expect(schema.format).toBe(${JSON.stringify(formatName)});
  expect(schema.def.format).toBe(${JSON.stringify(formatName)});

  for (const sample of VALID_SAMPLES) {
    expect(schema.safeParse(sample).success).toBe(true);
    expect(schema.parse(sample)).toBe(sample);
  }
  for (const sample of INVALID_SAMPLES) {
    expect(schema.safeParse(sample).success).toBe(false);
  }
});

test("z.${method}() custom errors, mini export, and compile() integration", () => {
  const custom = z.${method}("Bad ${formatName}");
  const bad = custom.safeParse(INVALID_SAMPLES[0]);
  expect(bad.success).toBe(false);
  if (!bad.success) {
    expect(bad.error.issues[0]?.code).toBe("invalid_format");
    expect(bad.error.issues[0]?.message).toBe("Bad ${formatName}");
  }

  const miniSchema = zm.${method}();
  for (const sample of VALID_SAMPLES) {
    expect(miniSchema.safeParse(sample).success).toBe(true);
  }
  for (const sample of INVALID_SAMPLES) {
    expect(miniSchema.safeParse(sample).success).toBe(false);
  }

  const compiled = z.compile(z.${method}());
  expect(compiled.safeParse(VALID_SAMPLES[0]).success).toBe(true);
  expect(compiled.safeParse(INVALID_SAMPLES[0]).success).toBe(false);
});
`;

  return {
    id,
    packageName: `innodata-zod/${id}`,
    title: input.title,
    description: input.description,
    difficulty: input.difficulty,
    targetSurface: "v4 core + classic + mini",
    keywords: ["zod", "typescript", "string-format", formatName, method],
    sourcePaths: [
      "packages/zod/src/v4/core/regexes.ts",
      "packages/zod/src/v4/classic/schemas.ts",
      "packages/zod/src/v4/mini/schemas.ts",
    ],
    relatedTestPaths: [
      "packages/zod/src/v4/classic/tests/string-formats.test.ts",
      "packages/zod/src/v4/mini/tests/checks.test.ts",
    ],
    publicSurface: [`core.regexes.${method}`, `classic z.${method}`, `mini z.${method}`],
    behaviourToAdd: input.description,
    compatibilityRisks: [
      "Regex must be anchored (^...$) without stateful g/y flags and without catastrophic backtracking.",
      "Format string name must match def.format across both classic and mini custom string format factories.",
    ],
    absentSymbolsToVerify: [`const ${method}:`, `function ${method}(`],
    featureTestRepoPath,
    featureTestContent,
    failToPassTests: [featureTestRepoPath],
    passToPassTests: [
      "packages/zod/src/v4/classic/tests/string-formats.test.ts",
      "packages/zod/src/v4/mini/tests/checks.test.ts",
    ],
    referenceEdits,
    mutationDescription: `Weakens core.regexes.${method} so invalid edge cases erroneously pass validation`,
    mutationEdits,
    instructionMarkdown: `# Task: ${input.title}

## Overview
${input.description}
${input.instructionDetails ? `\n${input.instructionDetails}\n` : ""}
## Requirements
1. Export \`${method}: RegExp\` from \`packages/zod/src/v4/core/regexes.ts\`.
2. Export \`${method}(_params?)\` in both \`packages/zod/src/v4/classic/schemas.ts\` and \`packages/zod/src/v4/mini/schemas.ts\` backed by \`core._stringFormat(..., ${JSON.stringify(formatName)}, regexes.${method}, _params)\`.
3. Support custom error strings/params, report \`code: "invalid_format"\` with \`format: ${JSON.stringify(formatName)}\`, and work cleanly with \`z.compile()\`.
`,
    rubric: scoreRubric({
      clarity: 2,
      scope: 2,
      testability: 2,
      repositoryFit: 2,
      regressionRisk: 2,
      reproducibility: 2,
      notes: "Synthesized custom string-format validator spanning core/regexes + classic + mini.",
    }),
  };
}

interface StringOverwriteSynthesisInput {
  id: string;
  title: string;
  description: string;
  difficulty: "small" | "medium" | "large";
  methodName: string;
  normalizeForm?: "NFC" | "NFD" | "NFKC" | "NFKD";
  stripPattern: string;
  stripFlags: string;
  replacement: string;
  trim?: boolean;
  caseTransform?: "lower" | "upper";
  mutatedReplacement: string;
  cases: Array<{ input: string; expected: string }>;
  instructionDetails?: string;
}

function buildStringOverwriteBlueprint(
  analysis: ZodRepoSurfaceAnalysis,
  input: StringOverwriteSynthesisInput
): TaskBlueprint {
  const id = assertSafeTaskId(input.id);
  const method = assertSafeMethodName(input.methodName);
  const coreFn = `_${method}`;
  assertSafeRegex(input.stripPattern, input.stripFlags, SAFE_OVERWRITE_FLAGS_RE, `${id}.stripPattern`);

  const lines: string[] = ["let out = input;"];
  if (input.normalizeForm) {
    lines.push(`out = out.normalize(${JSON.stringify(input.normalizeForm)});`);
  }
  lines.push(
    `out = out.replace(new RegExp(${JSON.stringify(input.stripPattern)}, ${JSON.stringify(input.stripFlags)}), ${JSON.stringify(input.replacement)});`
  );
  if (input.trim) {
    lines.push("out = out.trim();");
  }
  if (input.caseTransform === "lower") {
    lines.push("out = out.toLowerCase();");
  } else if (input.caseTransform === "upper") {
    lines.push("out = out.toUpperCase();");
  }
  if (input.normalizeForm === "NFD") {
    lines.push('out = out.normalize("NFC");');
  }
  lines.push("return out;");

  const mutatedLines = lines.map((line) =>
    line.includes(JSON.stringify(input.replacement))
      ? line.replace(JSON.stringify(input.replacement), JSON.stringify(input.mutatedReplacement))
      : line
  );

  const coreImpl = `export function ${coreFn}(): checks.$ZodCheckOverwrite<string> {
  return _overwrite((input) => {
    ${lines.join("\n    ")}
  });
}`;

  const mutatedCoreImpl = `export function ${coreFn}(): checks.$ZodCheckOverwrite<string> {
  return _overwrite((input) => {
    ${mutatedLines.join("\n    ")}
  });
}`;

  const referenceEdits: FileEdit[] = [
    {
      filePath: "packages/zod/src/v4/core/api.ts",
      mode: "insertAfter",
      anchor: analysis.anchors.coreApiStringOverwriteTail,
      content: `\n// ${method}\n// @__NO_SIDE_EFFECTS__\n${coreImpl}`,
    },
    {
      filePath: "packages/zod/src/v4/classic/checks.ts",
      mode: "insertAfter",
      anchor: analysis.anchors.classicChecksLastAliasLine,
      content: `\n  ${coreFn} as ${method},`,
    },
    {
      filePath: "packages/zod/src/v4/mini/checks.ts",
      mode: "insertAfter",
      anchor: analysis.anchors.miniChecksLastAliasLine,
      content: `\n  ${coreFn} as ${method},`,
    },
    {
      filePath: "packages/zod/src/v4/classic/schemas.ts",
      mode: "replace",
      anchor: analysis.anchors.classicStringInterfaceMethodTail,
      content: insertBeforeAnchorTail(
        analysis.anchors.classicStringInterfaceMethodTail,
        "\n}",
        `  ${method}(): this;`
      ),
    },
    {
      filePath: "packages/zod/src/v4/classic/schemas.ts",
      mode: "replace",
      anchor: analysis.anchors.classicStringDerivedMethodTail,
      content: insertBeforeAnchorTail(
        analysis.anchors.classicStringDerivedMethodTail,
        "\n    }\n  )\n);",
        `      ${method}() {\n        return this.check(checks.${method}());\n      },`
      ),
    },
  ];

  const mutationEdits: FileEdit[] = [
    {
      filePath: "packages/zod/src/v4/core/api.ts",
      mode: "replace",
      anchor: coreImpl,
      content: mutatedCoreImpl,
    },
  ];

  const featureTestRepoPath = `packages/zod/src/v4/classic/tests/string-${method}.test.ts`;
  const featureTestContent = `import { expect, test } from "vitest";
import * as z from "zod/v4";
import * as zm from "zod/v4-mini";

const CASES = ${JSON.stringify(input.cases, null, 2)};

test("classic ZodString.${method}() transforms input strings as specified", () => {
  const schema = z.string().${method}();
  for (const c of CASES) {
    expect(schema.parse(c.input)).toBe(c.expected);
  }
  expect(schema.safeParse(42).success).toBe(false);
});

test("${method}() composes with checks, standalone z.${method}(), mini, and compile()", () => {
  const chained = z.string().${method}().min(1).toLowerCase();
  const sample = CASES[0]!;
  expect(chained.parse(sample.input)).toBe(sample.expected.toLowerCase());

  const standalone = z.string().check(z.${method}());
  expect(standalone.parse(sample.input)).toBe(sample.expected);

  const miniSchema = zm.string().check(zm.${method}());
  expect(miniSchema.parse(sample.input)).toBe(sample.expected);

  const compiled = z.compile(z.string().${method}());
  expect(compiled.parse(sample.input)).toBe(sample.expected);
});
`;

  return {
    id,
    packageName: `innodata-zod/${id}`,
    title: input.title,
    description: input.description,
    difficulty: input.difficulty,
    targetSurface: "v4 core + classic + mini",
    keywords: ["zod", "typescript", "string", "overwrite", method],
    sourcePaths: [
      "packages/zod/src/v4/core/api.ts",
      "packages/zod/src/v4/classic/checks.ts",
      "packages/zod/src/v4/classic/schemas.ts",
      "packages/zod/src/v4/mini/checks.ts",
    ],
    relatedTestPaths: ["packages/zod/src/v4/classic/tests/string.test.ts", "packages/zod/src/v4/mini/tests/checks.test.ts"],
    publicSurface: [`core.${coreFn}`, `classic z.${method}`, `classic ZodString.prototype.${method}`, `mini z.${method}`],
    behaviourToAdd: input.description,
    compatibilityRisks: [
      "Must execute as a `$ZodCheckOverwrite<string>` check so validation checks run in pipeline order.",
      "Must remain synchronous and compatible with `z.compile()`.",
    ],
    absentSymbolsToVerify: [`function ${coreFn}(`, `${method}(`],
    featureTestRepoPath,
    featureTestContent,
    failToPassTests: [featureTestRepoPath],
    passToPassTests: [
      "packages/zod/src/v4/classic/tests/string.test.ts",
      "packages/zod/src/v4/mini/tests/checks.test.ts",
    ],
    referenceEdits,
    mutationDescription: `Uses incorrect replacement string in ${coreFn}`,
    mutationEdits,
    instructionMarkdown: `# Task: ${input.title}

## Overview
${input.description}
${input.instructionDetails ? `\n${input.instructionDetails}\n` : ""}
## Requirements
1. Implement \`${coreFn}()\` returning \`checks.$ZodCheckOverwrite<string>\` in \`packages/zod/src/v4/core/api.ts\`.
2. Export \`${coreFn} as ${method}\` from \`packages/zod/src/v4/classic/checks.ts\` and \`packages/zod/src/v4/mini/checks.ts\`.
3. Add \`.${method}()\` on \`_ZodString\` and \`ZodString\` in \`packages/zod/src/v4/classic/schemas.ts\`.
4. Ensure chaining (\`.min()\`, \`.toLowerCase()\`), standalone \`z.${method}()\`, \`zod/v4-mini\`, and \`z.compile()\` all work cleanly.
`,
    rubric: scoreRubric({
      clarity: 2,
      scope: 2,
      testability: 2,
      repositoryFit: 2,
      regressionRisk: 2,
      reproducibility: 2,
      notes: "Synthesized string overwrite check spanning core + classic + mini.",
    }),
  };
}

/**
 * Dynamically inspect a checked-out Zod repository and synthesize verified feature-development
 * task blueprints for missing parity exports, numeric overwrites, string formats, and string transforms.
 */
export function discoverDynamicBlueprints(
  repoPath: string,
  options: { limit?: number } = {}
): {
  analysis: ZodRepoSurfaceAnalysis;
  opportunities: DiscoveredOpportunity[];
  blueprints: TaskBlueprint[];
} {
  const analysis = analyzeZodSurface(repoPath);
  const opportunities: DiscoveredOpportunity[] = [];
  const blueprints: TaskBlueprint[] = [];

  // 1. Live-discovered classic -> mini check parity gaps
  for (const gap of analysis.classicOnlyCheckGaps) {
    const bp = buildSurfaceParityBlueprint(analysis, gap);
    opportunities.push({
      id: bp.id,
      family: "surface-parity",
      title: bp.title,
      methodName: gap.publicName,
      surface: bp.targetSurface,
      alreadyExistsInRepo: false,
      reason: `classic/checks.ts exports ${gap.coreName} as ${gap.publicName}, absent from mini/checks.ts`,
    });
    blueprints.push(bp);
  }

  // 2. Live-checked numeric overwrite opportunities
  const clampAbsent =
    !analysis.coreApiExports.includes("_clamp") && !analysis.classicNumberMethods.includes("clamp");
  if (clampAbsent) {
    const bp = buildNumberOverwriteBlueprint(analysis, {
      id: "zod-number-clamp",
      title: "Add numeric range clamping overwrite check and ZodNumber .clamp(min, max)",
      description:
        "Clamp parsed numbers into an inclusive [min, max] interval (normalizing -0 to 0 and validating bounds) across core, classic, and mini.",
      difficulty: "medium",
      methodName: "clamp",
      mode: "clamp",
    });
    opportunities.push({
      id: bp.id,
      family: "number-overwrite",
      title: bp.title,
      methodName: "clamp",
      surface: bp.targetSurface,
      alreadyExistsInRepo: false,
      reason: "_clamp and ZodNumber.clamp are absent from core/api.ts and classic/schemas.ts",
    });
    blueprints.push(bp);
  }

  // 3. Live-checked custom string format opportunities
  const semverAbsent =
    !analysis.coreRegexExports.includes("semver") &&
    !analysis.classicFormatHelpers.includes("semver") &&
    !analysis.miniFormatHelpers.includes("semver");
  if (semverAbsent) {
    const bp = buildStringFormatBlueprint(analysis, {
      id: "zod-format-semver",
      title: "Add SemVer 2.0.0 string format validator (z.semver() / zm.semver())",
      description:
        "Add a strict Semantic Versioning 2.0.0 regex and top-level z.semver() schema helper across core regexes, classic, and mini.",
      difficulty: "small",
      methodName: "semver",
      formatName: "semver",
      regexSource:
        "^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-((?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\\.(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\\+([0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*))?$",
      regexFlags: "",
      mutatedRegexSource: "^\\d+\\.\\d+\\.\\d+(?:-[0-9A-Za-z.-]+)?(?:\\+[0-9A-Za-z.-]+)?$",
      validSamples: ["1.0.0", "0.0.4", "2.1.3-alpha.1", "1.0.0-0.3.7+build.123", "1.0.0-x-y-z.--"],
      invalidSamples: ["01.0.0", "v1.0.0", "1.0", "1.0.0-01", "1.0.0+", "1.0.0-", 42],
    });
    opportunities.push({
      id: bp.id,
      family: "string-format",
      title: bp.title,
      methodName: "semver",
      surface: bp.targetSurface,
      alreadyExistsInRepo: false,
      reason: "regexes.semver and z.semver() are absent from core/regexes.ts, classic, and mini",
    });
    blueprints.push(bp);
  }

  // 4. Live-checked string overwrite opportunities
  const stripDiacriticsAbsent =
    !analysis.coreApiExports.includes("_stripDiacritics") &&
    !analysis.classicStringMethods.includes("stripDiacritics");
  if (stripDiacriticsAbsent) {
    const bp = buildStringOverwriteBlueprint(analysis, {
      id: "zod-string-strip-diacritics",
      title: "Add Unicode diacritic stripping overwrite check and ZodString .stripDiacritics()",
      description:
        "Normalize Unicode strings to NFD, remove combining diacritical marks (U+0300..U+036F), and re-compose to NFC across core, classic, and mini.",
      difficulty: "small",
      methodName: "stripDiacritics",
      normalizeForm: "NFD",
      stripPattern: "[\\u0300-\\u036f]+",
      stripFlags: "g",
      replacement: "",
      mutatedReplacement: "?",
      cases: [
        { input: "Café crème", expected: "Cafe creme" },
        { input: "naïve façade", expected: "naive facade" },
        { input: "São Paulo", expected: "Sao Paulo" },
        { input: "plain ascii 123", expected: "plain ascii 123" },
      ],
    });
    opportunities.push({
      id: bp.id,
      family: "string-overwrite",
      title: bp.title,
      methodName: "stripDiacritics",
      surface: bp.targetSurface,
      alreadyExistsInRepo: false,
      reason: "_stripDiacritics and ZodString.stripDiacritics are absent from core/api.ts and classic/schemas.ts",
    });
    blueprints.push(bp);
  }

  // 5. Additional numeric overwrite candidate
  const roundAbsent =
    !analysis.coreApiExports.includes("_round") && !analysis.classicNumberMethods.includes("round");
  if (roundAbsent) {
    const bp = buildNumberOverwriteBlueprint(analysis, {
      id: "zod-number-round",
      title: "Add decimal rounding overwrite check and ZodNumber .round(decimals?)",
      description:
        "Round parsed numbers to a configurable non-negative integer decimal precision (normalizing -0 to 0) across core, classic, and mini.",
      difficulty: "medium",
      methodName: "round",
      mode: "round",
    });
    opportunities.push({
      id: bp.id,
      family: "number-overwrite",
      title: bp.title,
      methodName: "round",
      surface: bp.targetSurface,
      alreadyExistsInRepo: false,
      reason: "_round and ZodNumber.round are absent from core/api.ts and classic/schemas.ts",
    });
    blueprints.push(bp);
  }

  // 6. Additional string format candidate
  const hexColorAbsent =
    !analysis.coreRegexExports.includes("hexColor") &&
    !analysis.classicFormatHelpers.includes("hexColor") &&
    !analysis.miniFormatHelpers.includes("hexColor");
  if (hexColorAbsent) {
    const bp = buildStringFormatBlueprint(analysis, {
      id: "zod-format-hex-color",
      title: "Add CSS hex color string format validator (z.hexColor() / zm.hexColor())",
      description:
        "Validate 3-, 4-, 6-, and 8-digit CSS hexadecimal color strings (#RGB, #RGBA, #RRGGBB, #RRGGBBAA) across core, classic, and mini.",
      difficulty: "small",
      methodName: "hexColor",
      formatName: "hex_color",
      regexSource: "^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$",
      regexFlags: "",
      mutatedRegexSource: "^#[0-9a-fA-F]+$",
      validSamples: ["#fff", "#0f08", "#1a2b3c", "#1A2B3C80"],
      invalidSamples: ["fff", "#12", "#12345", "#1234567", "#GGGGGG", 123],
    });
    opportunities.push({
      id: bp.id,
      family: "string-format",
      title: bp.title,
      methodName: "hexColor",
      surface: bp.targetSurface,
      alreadyExistsInRepo: false,
      reason: "regexes.hexColor and z.hexColor() are absent from core/regexes.ts, classic, and mini",
    });
    blueprints.push(bp);
  }

  const limit = options.limit !== undefined && options.limit > 0 ? options.limit : blueprints.length;
  return {
    analysis,
    opportunities: opportunities.slice(0, limit),
    blueprints: blueprints.slice(0, limit),
  };
}

/** Synthesize a validated Harbor 0.25.x TaskBlueprint from a declarative JSON feature specification. */
export function synthesizeBlueprintFromSpec(repoPath: string, spec: CustomDynamicSpec): TaskBlueprint {
  if (!spec || typeof spec !== "object") {
    throw new Error("Invalid custom task spec: expected JSON object");
  }
  const analysis = analyzeZodSurface(repoPath);
  const id = assertSafeTaskId(spec.id);
  const methodName = assertSafeMethodName(spec.methodName);
  const difficulty = spec.difficulty ?? "small";

  if (spec.family === "string-format") {
    if (!spec.formatName || !spec.regexSource || !spec.validSamples?.length || !spec.invalidSamples?.length) {
      throw new Error(
        `string-format spec "${id}" requires formatName, regexSource, validSamples[], and invalidSamples[]`
      );
    }
    return buildStringFormatBlueprint(analysis, {
      id,
      title: spec.title,
      description: spec.description ?? `Add ${methodName}() string format validator`,
      difficulty,
      methodName,
      formatName: spec.formatName,
      regexSource: spec.regexSource,
      regexFlags: spec.regexFlags ?? "",
      mutatedRegexSource: spec.mutatedRegexSource ?? "^.*$",
      validSamples: spec.validSamples,
      invalidSamples: spec.invalidSamples,
      instructionDetails: spec.instructionDetails,
    });
  }

  if (spec.family === "number-overwrite") {
    const mode = spec.numberMode ?? "clamp";
    return buildNumberOverwriteBlueprint(analysis, {
      id,
      title: spec.title,
      description: spec.description ?? `Add ZodNumber .${methodName}() overwrite check`,
      difficulty,
      methodName,
      mode,
      customCases: spec.numberCases,
      instructionDetails: spec.instructionDetails,
    });
  }

  if (spec.family === "string-overwrite") {
    if (!spec.stripPattern || !spec.stringCases?.length) {
      throw new Error(`string-overwrite spec "${id}" requires stripPattern and stringCases[]`);
    }
    return buildStringOverwriteBlueprint(analysis, {
      id,
      title: spec.title,
      description: spec.description ?? `Add ZodString .${methodName}() overwrite check`,
      difficulty,
      methodName,
      normalizeForm: spec.normalizeForm,
      stripPattern: spec.stripPattern,
      stripFlags: spec.stripFlags ?? "g",
      replacement: spec.replacement ?? "",
      trim: spec.trim,
      caseTransform: spec.caseTransform,
      mutatedReplacement: spec.mutatedReplacement ?? "?",
      cases: spec.stringCases,
      instructionDetails: spec.instructionDetails,
    });
  }

  throw new Error(`Unsupported custom spec family "${String((spec as { family?: unknown }).family)}"`);
}

/** Resolve a TaskBlueprint from a custom JSON spec file, the curated catalog, or dynamic discovery. */
export function resolveBlueprint(repoPath: string, taskId: string, specPath?: string): TaskBlueprint {
  if (specPath) {
    const raw = JSON.parse(readUtf8(path.resolve(specPath))) as CustomDynamicSpec;
    const bp = synthesizeBlueprintFromSpec(repoPath, raw);
    if (taskId && bp.id !== taskId) {
      throw new Error(`Spec file id "${bp.id}" does not match requested taskId "${taskId}"`);
    }
    return bp;
  }

  const curated = ZOD_TASK_BLUEPRINTS.find((b) => b.id === taskId);
  if (curated) return curated;

  if (!fs.existsSync(path.join(path.resolve(repoPath), "packages/zod/src/v4/core/api.ts"))) {
    throw new Error(`Unknown taskId "${taskId}" (curated lookup failed and dynamic repo not available at ${repoPath})`);
  }

  const { blueprints } = discoverDynamicBlueprints(repoPath);
  const dynamic = blueprints.find((b) => b.id === taskId);
  if (dynamic) return dynamic;

  throw new Error(`Unknown taskId "${taskId}"`);
}
