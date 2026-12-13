export type TaskOrigin = "curated" | "dynamic";
export type ZodSurfaceKey = "core" | "classic" | "mini";
export type TaskDifficulty = "small" | "medium" | "large";
export type MutationStrength = "strong" | "moderate" | "upper";

export interface TaskPackage {
  id: string;
  title: string;
  shortTitle: string;
  type: TaskOrigin;
  family?: string;
  subsystem: string;
  difficulty: TaskDifficulty;
  surface: string;
  surfaces: ZodSurfaceKey[];
  category: string;
  description: string;
  summary: string;
  baseCommit: string;
  validatedAt: string;
  harborLintErrors: number;
  nopReward: number;
  oracleReward: number;
  mutationReward: number;
  mutationStrength: MutationStrength;
  regressionPassed: number;
  regressionTotal: number;
  featurePassed: number;
  featureTotal: number;
  mutationFeaturePassed: number;
  durations: {
    nop: string;
    oracle: string;
    mutation: string;
    nopSec: number;
    oracleSec: number;
    mutationSec: number;
  };
  mutationNote: string;
  status: "ready";
  changedFiles: string[];
  featureTestFile: string;
  artifacts: string[];
  requirements: string[];
  acceptanceCriteria: string[];
  edgeCases: string[];
  nonGoals: string[];
}

export interface CliFlagSpec {
  name: string;
  syntax: string;
  type: "string" | "boolean" | "enum" | "integer";
  required?: boolean;
  defaultValue?: string | boolean;
  options?: string[];
  description: string;
}

export interface CliCommand {
  id: string;
  command: string;
  group: "factory" | "website";
  shortDescription: string;
  description: string;
  example: string;
  flags: string[];
  flagSpecs: CliFlagSpec[];
  sampleOutput: string;
}

export interface PipelineStage {
  id: string;
  step: string;
  name: string;
  command: string;
  tagline: string;
  description: string;
  emits: string[];
  guarantees: string[];
  terminalLines: string[];
}

export interface OnboardingStep {
  id: string;
  number: number;
  title: string;
  estimate: string;
  why: string;
  commands: {
    curated: string;
    dynamic: string;
    spec: string;
  };
  expectedOutput: {
    curated: string;
    dynamic: string;
    spec: string;
  };
  milestone: string;
}

export interface EngineeringFix {
  id: string;
  category: string;
  title: string;
  symptom: string;
  resolution: string;
}

export const PROJECT_META = {
  name: "Quinox",
  cliName: "quinox",
  version: "1.0.0",
  tagline: "Turn pinned repositories into verified coding benchmarks.",
  description:
    "Quinox is a zero-runtime-dependency TypeScript CLI that inspects colinhacks/zod (v4.6.7), generates self-contained Harbor 0.25.0 feature-development task packages, and verifies every task in isolated Docker containers with nop, oracle, and semantic mutation controls.",
  githubUrl: "https://github.com/LazarusEffect-dotcom/Quinox",
  targetRepo: "https://github.com/colinhacks/zod",
  targetRepoShort: "colinhacks/zod",
  targetVersion: "v4.6.7",
  baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
  baseCommitShort: "b500a2ee",
  harborVersion: "0.25.0",
  packageManager: "nub@0.8.3",
  nodeRequirement: ">= 24.0.0",
  testRunner: "Vitest (zod + compile-mode + tsc)",
  dockerBaseImage:
    "node:24.13.0-bookworm-slim@sha256:4660b1ca8b28d6d1906fd644abe34b2ed81d15434d26d845ef0aced307cf4b6f",
  cliUnitTestsPassed: 13,
  cliUnitTestsTotal: 13,
  verifiedDate: "Dec 6, 2026",
} as const;

export const TASKS: TaskPackage[] = [
  {
    id: "zod-array-unique",
    title: "Array Uniqueness Validation",
    shortTitle: "z.unique() / .unique()",
    type: "curated",
    subsystem: "Collection Check & JSON Schema",
    difficulty: "medium",
    surface: "v4 core + classic + mini",
    surfaces: ["core", "classic", "mini"],
    category: "feature-development",
    description:
      "First-class uniqueness validation ($ZodCheckUnique, z.unique(), ZodArray.prototype.unique()) with structural deep equality, custom key selector, structured duplicate issues, and JSON Schema uniqueItems emission.",
    summary:
      "Add first-class array uniqueness validation to Zod v4 across core, classic, and mini. Consumers validate uniqueness via .unique(params?) on ZodArray or standalone z.unique(params?) / zm.unique(params?), supporting structural equality, an optional by selector, and JSON Schema uniqueItems output.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    validatedAt: "2026-12-06T11:24:16.782Z",
    harborLintErrors: 0,
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.8333,
    mutationStrength: "upper",
    regressionPassed: 588,
    regressionTotal: 588,
    featurePassed: 12,
    featureTotal: 12,
    mutationFeaturePassed: 10,
    durations: {
      nop: "41.2s",
      oracle: "58.6s",
      mutation: "58.8s",
      nopSec: 41.2,
      oracleSec: 58.6,
      mutationSec: 58.8,
    },
    mutationNote:
      "Coerces non-null objects with String(keyVal) instead of structural _deepKey comparison (10/12 feature tests pass; 2 structural equality tests fail).",
    status: "ready",
    changedFiles: [
      "packages/zod/src/v4/core/checks.ts",
      "packages/zod/src/v4/core/api.ts",
      "packages/zod/src/v4/core/json-schema-processors.ts",
      "packages/zod/src/v4/classic/checks.ts",
      "packages/zod/src/v4/classic/schemas.ts",
      "packages/zod/src/v4/mini/checks.ts",
    ],
    featureTestFile: "packages/zod/src/v4/classic/tests/array-unique.test.ts",
    artifacts: [
      "instruction.md",
      "task.toml",
      "environment/Dockerfile",
      "solution/solve.sh",
      "solution/reference.patch",
      "tests/test.sh",
      "tests/array-unique.test.ts",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "validation/report.json",
    ],
    requirements: [
      "Define $ZodCheckUnique and $ZodCheckUniqueDef in packages/zod/src/v4/core/checks.ts with check: \"unique\" and optional by?: (item: T) => unknown.",
      "Export _unique and $ZodCheckUniqueParams from core/api.ts and re-export unique in classic/checks.ts and mini/checks.ts.",
      "Add .unique(params?) on ZodArray<T> in classic/schemas.ts with inferred item typing for by.",
      "Compare elements structurally when by is omitted (NaN equals NaN, -0 equals 0, order-independent plain objects, Date timestamps).",
      "Push custom duplicate issues at path: [i] carrying params: { firstIndex, duplicateIndex: i } and respecting abort: true.",
      "Emit uniqueItems: true in json-schema-processors.ts only when no custom by selector is attached.",
    ],
    acceptanceCriteria: [
      "z.array(z.number()).unique().parse([1, 2, 1, 3, 2]) reports duplicate issues at paths [2] and [4] with firstIndex and duplicateIndex.",
      "Plain objects [{ a: 1, b: 2 }, { b: 2, a: 1 }] are detected as structural duplicates when by is omitted.",
      "z.array(z.object({ id: z.number(), name: z.string() })).unique({ by: (u) => u.id, abort: true }) infers u cleanly and stops at first duplicate.",
      "zm.array(zm.string()).check(zm.unique()) works identically in zod/v4-mini.",
      "z.toJSONSchema(z.array(z.string()).unique()) emits uniqueItems: true while custom by omits it.",
    ],
    edgeCases: [
      "Empty arrays [] and single-element arrays always pass.",
      "Cyclic object references are guarded without causing a stack overflow.",
      "NaN values are treated as duplicates of NaN.",
      "Non-array inputs guard Array.isArray(payload.value) and never throw TypeError.",
    ],
    nonGoals: [
      "Do not modify packages/zod/src/v3.",
      "Do not change package.json versions or lockfiles.",
    ],
  },
  {
    id: "zod-error-path-filter",
    title: "Error Path Filtering & Grouping",
    shortTitle: "groupErrorByPath() / filterError()",
    type: "curated",
    subsystem: "Recursive Error Traversal & Security",
    difficulty: "medium",
    surface: "v4 core + classic + mini",
    surfaces: ["core", "classic", "mini"],
    category: "feature-development",
    description:
      "Structured error path indexing (groupErrorByPath) and non-mutating error filtering (filterError) with recursive union/key/element unpacking and prototype-pollution guards.",
    summary:
      "Add groupErrorByPath and filterError to packages/zod/src/v4/core/errors.ts and re-export them from core, classic, and mini so callers can index mapped issues by dot-path strings and derive filtered ZodError instances without mutating the source error.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    validatedAt: "2026-12-06T11:10:15.030Z",
    harborLintErrors: 0,
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.5556,
    mutationStrength: "moderate",
    regressionPassed: 249,
    regressionTotal: 249,
    featurePassed: 9,
    featureTotal: 9,
    mutationFeaturePassed: 5,
    durations: {
      nop: "45.4s",
      oracle: "61.0s",
      mutation: "57.9s",
      nopSec: 45.4,
      oracleSec: 61.0,
      mutationSec: 57.9,
    },
    mutationNote:
      "Skips nested invalid_union / invalid_key / invalid_element recursion in groupErrorByPath and returns an empty ZodError instead of null from filterError (5/9 feature tests pass).",
    status: "ready",
    changedFiles: [
      "packages/zod/src/v4/core/errors.ts",
      "packages/zod/src/v4/classic/external.ts",
      "packages/zod/src/v4/mini/external.ts",
    ],
    featureTestFile: "packages/zod/src/v4/classic/tests/error-path-filter.test.ts",
    artifacts: [
      "instruction.md",
      "task.toml",
      "environment/Dockerfile",
      "solution/solve.sh",
      "solution/reference.patch",
      "tests/test.sh",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "validation/report.json",
    ],
    requirements: [
      "Implement overloaded groupErrorByPath(error, mapper?) matching formatError/treeifyError conventions.",
      "Recursively unpack nested invalid_union (when errors.length > 0), invalid_key, and invalid_element issues by prepending issue.path.",
      "Group leaf issues under toDotPath(fullPath), using \"\" for root-level issues.",
      "Guard against prototype-property collisions (__proto__, constructor, toString) using own enumerable property definitions.",
      "Implement filterError(error, predicate) returning null when 0 issues match or a new non-mutated instance preserving error class/prototype.",
      "Re-export both utilities across core, classic/external.ts, and mini/external.ts.",
    ],
    acceptanceCriteria: [
      "z.groupErrorByPath(err) accurately groups root (\"\"), object (\"user.name\"), array (\"tags[0]\"), and union branch errors.",
      "zm.groupErrorByPath(err, (iss) => iss.code) infers Record<string, $ZodIssueCode[]>.",
      "Keys named __proto__, constructor, and toString are written safely as own enumerable properties.",
      "z.filterError(err, pred) returns a ZodError instance when matches exist, null when 0 match, and leaves err.issues unmodified.",
    ],
    edgeCases: [
      "Empty union errors: [] (e.g. multiple-match xor) fall through as leaf issues instead of being silently dropped.",
      "Special characters in path keys adhere to toDotPath quoting rules.",
    ],
    nonGoals: [
      "Do not modify packages/zod/src/v3.",
      "Do not alter flattenError, formatError, treeifyError, or prettifyError.",
    ],
  },
  {
    id: "zod-object-rename",
    title: "Object Schema Key Renaming",
    shortTitle: "ZodObject.rename()",
    type: "curated",
    subsystem: "Schema Transformation & Type-Level Utility",
    difficulty: "large",
    surface: "v4 core + classic",
    surfaces: ["core", "classic"],
    category: "feature-development",
    description:
      "Add util.rename() and ZodObject.prototype.rename(mapping) with compile-time Rename<Shape, Mapping> type remapping, key-swap support, and construction-time collision checks.",
    summary:
      "Add .rename(mapping) to ZodObject backed by util.rename() in core/util.ts, returning a new ZodObject with remapped keys while preserving field schemas, optionality, defaults, lazy descriptors, and strict/loose/catchall object config.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    validatedAt: "2026-12-06T11:41:22.078Z",
    harborLintErrors: 0,
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.7778,
    mutationStrength: "upper",
    regressionPassed: 316,
    regressionTotal: 316,
    featurePassed: 9,
    featureTotal: 9,
    mutationFeaturePassed: 7,
    durations: {
      nop: "45.4s",
      oracle: "63.0s",
      mutation: "69.7s",
      nopSec: 45.4,
      oracleSec: 63.0,
      mutationSec: 69.7,
    },
    mutationNote:
      "Skips collision detection against existing unrenamed keys and duplicate target keys in util.rename(), silently overwriting fields (7/9 feature tests pass).",
    status: "ready",
    changedFiles: [
      "packages/zod/src/v4/core/util.ts",
      "packages/zod/src/v4/classic/schemas.ts",
    ],
    featureTestFile: "packages/zod/src/v4/classic/tests/object-rename.test.ts",
    artifacts: [
      "instruction.md",
      "task.toml",
      "environment/Dockerfile",
      "solution/solve.sh",
      "solution/reference.patch",
      "tests/test.sh",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "validation/report.json",
    ],
    requirements: [
      "Export Rename<Shape, Mapping> type and rename(schema, mapping) in packages/zod/src/v4/core/util.ts.",
      "Preserve schema._zod.def configuration (catchall, strict/loose) and lazy property descriptors on shape.",
      "Throw descriptive Errors for non-plain mappings, refined schemas, unknown source keys, empty or \"__proto__\" targets, duplicate targets, and unrenamed key collisions.",
      "Support atomic key swaps such as { a: \"b\", b: \"a\" } without mutating the original schema.",
      "Expose strongly typed rename<const M>(mapping) on ZodObject in classic/schemas.ts.",
    ],
    acceptanceCriteria: [
      "User.rename({ first_name: \"firstName\" }) updates both runtime parsing and static z.infer<typeof Renamed>.",
      "z.strictObject({ a: z.string(), b: z.number() }).rename({ a: \"b\", b: \"a\" }) swaps schemas and preserves strict mode.",
      "z.toJSONSchema(Renamed) reflects renamed property names and required keys.",
      "All invalid mappings throw synchronously at schema construction time.",
    ],
    edgeCases: [
      "Empty mapping {} returns an equivalent cloned ZodObject.",
      "Optional and defaulted fields preserve exact input/output optionality.",
    ],
    nonGoals: [
      "Do not modify packages/zod/src/v3.",
      "Do not recursively rename keys inside nested child object schemas.",
    ],
  },
  {
    id: "zod-registry-query",
    title: "Registry Query & Metadata Lookup",
    shortTitle: "getById() / entries() / find()",
    type: "curated",
    subsystem: "Metadata Registry & GC-Safe Indexing",
    difficulty: "medium",
    surface: "v4 core",
    surfaces: ["core"],
    category: "feature-development",
    description:
      "Extend $ZodRegistry with getById(), GC-safe insertion-ordered entries(), and predicate find(), preserving WeakRef collectability, stale ID cleanup, and inherited metadata.",
    summary:
      "Extend $ZodRegistry in packages/zod/src/v4/core/registries.ts with getById(id), entries(), and find(predicate) so schemas registered in z.registry() or z.globalRegistry can be queried by ID, iterated in insertion order, and filtered by resolved metadata.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    validatedAt: "2026-12-06T11:47:38.398Z",
    harborLintErrors: 0,
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.5556,
    mutationStrength: "moderate",
    regressionPassed: 60,
    regressionTotal: 60,
    featurePassed: 9,
    featureTotal: 9,
    mutationFeaturePassed: 5,
    durations: {
      nop: "46.6s",
      oracle: "64.9s",
      mutation: "62.9s",
      nopSec: 46.6,
      oracleSec: 64.9,
      mutationSec: 62.9,
    },
    mutationNote:
      "Skips stale ID cleanup on re-registration and returns raw _map values instead of this.get(schema), breaking inherited metadata resolution (5/9 feature tests pass).",
    status: "ready",
    changedFiles: ["packages/zod/src/v4/core/registries.ts"],
    featureTestFile: "packages/zod/src/v4/classic/tests/registry-query.test.ts",
    artifacts: [
      "instruction.md",
      "task.toml",
      "environment/Dockerfile",
      "solution/solve.sh",
      "solution/reference.patch",
      "tests/test.sh",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "validation/report.json",
    ],
    requirements: [
      "Add getById(id: string): Schema | undefined to $ZodRegistry with stale _idmap cleanup on re-registration.",
      "Add entries() returning live [Schema, resolvedMeta][] tuples in insertion order without duplicating re-registered schemas.",
      "Use WeakRef-compatible tracking internally so unreferenced schemas remain garbage-collectable.",
      "Add find(predicate) receiving resolved metadata (including parent-inherited metadata via this.get(schema)).",
      "Keep clear() and remove(schema) synchronized across _map, _idmap, and live entry tracking.",
    ],
    acceptanceCriteria: [
      "reg.getById(\"id\") returns the registered schema, cleans up old IDs on re-registration, and returns undefined after remove/clear.",
      "reg.entries() preserves first-registration insertion order and resolves inherited metadata.",
      "reg.find((meta, schema) => ...) returns matching live schemas in insertion order.",
    ],
    edgeCases: [
      "Schemas registered without metadata appear in entries() with undefined metadata.",
      "Re-assigning an ID to a new schema or removing an unrelated schema never corrupts _idmap.",
    ],
    nonGoals: [
      "Preserve _idmap as Map<string, Schema> for backwards compatibility.",
      "Do not modify packages/zod/src/v3.",
    ],
  },
  {
    id: "zod-string-collapse-whitespace",
    title: "String Collapse Whitespace Transform",
    shortTitle: "collapseWhitespace()",
    type: "curated",
    subsystem: "Overwrite Check & AOT Compilation",
    difficulty: "small",
    surface: "v4 core + classic + mini",
    surfaces: ["core", "classic", "mini"],
    category: "feature-development",
    description:
      "Unicode-aware whitespace collapsing overwrite check (_collapseWhitespace / ZodString.prototype.collapseWhitespace({ trim? })) composable with string checks and z.compile().",
    summary:
      "Add a collapseWhitespace overwrite check and ZodString method across core, classic, and mini that normalizes consecutive Unicode whitespace runs (/\\s+/g) into single ASCII spaces and trims leading/trailing whitespace by default.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    validatedAt: "2026-12-06T11:27:03.493Z",
    harborLintErrors: 0,
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.3333,
    mutationStrength: "strong",
    regressionPassed: 261,
    regressionTotal: 261,
    featurePassed: 9,
    featureTotal: 9,
    mutationFeaturePassed: 3,
    durations: {
      nop: "39.5s",
      oracle: "57.2s",
      mutation: "57.8s",
      nopSec: 39.5,
      oracleSec: 57.2,
      mutationSec: 57.8,
    },
    mutationNote:
      "Replaces only ASCII space literals (/ +/g) instead of Unicode whitespace (/\\s+/g) and always trims even when trim: false (3/9 feature tests pass).",
    status: "ready",
    changedFiles: [
      "packages/zod/src/v4/core/api.ts",
      "packages/zod/src/v4/classic/checks.ts",
      "packages/zod/src/v4/classic/schemas.ts",
      "packages/zod/src/v4/mini/checks.ts",
    ],
    featureTestFile: "packages/zod/src/v4/classic/tests/string-collapse-whitespace.test.ts",
    artifacts: [
      "instruction.md",
      "task.toml",
      "environment/Dockerfile",
      "solution/solve.sh",
      "solution/reference.patch",
      "tests/test.sh",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "validation/report.json",
    ],
    requirements: [
      "Define $ZodCollapseWhitespaceOptions ({ trim?: boolean }) and _collapseWhitespace(options?) in core/api.ts using _overwrite.",
      "Re-export collapseWhitespace in classic/checks.ts and mini/checks.ts.",
      "Add .collapseWhitespace(options?) to _ZodString in classic/schemas.ts.",
      "Collapse all Unicode whitespace runs (/\\s+/g) to a single space \" \", trimming edges unless trim === false.",
      "Remain fully composable with .min(), .max(), .toLowerCase(), and AOT z.compile().",
    ],
    acceptanceCriteria: [
      "z.string().collapseWhitespace().parse(\"  hello\\t\\n  world  \") returns \"hello world\".",
      "z.string().collapseWhitespace({ trim: false }).parse(\"   hello   world   \") returns \" hello world \".",
      "Whitespace-only input returns \"\" when trim: true and \" \" when trim: false.",
      "zm.string().check(zm.collapseWhitespace()) and z.compile(...) produce identical output.",
    ],
    edgeCases: [
      "Empty string \"\" always returns \"\" regardless of trim option.",
      "Non-ASCII Unicode whitespace such as non-breaking space (\\u00a0) collapses cleanly to \" \".",
    ],
    nonGoals: [
      "Do not modify packages/zod/src/v3.",
      "Do not alter existing trim() or slugify() behavior.",
    ],
  },
  {
    id: "zod-mini-parity-slugify",
    title: "Mini Surface Parity: slugify",
    shortTitle: "zm.slugify() Parity",
    type: "dynamic",
    family: "surface-parity",
    subsystem: "Live AST Classic/Mini Parity",
    difficulty: "small",
    surface: "v4 mini (live diff)",
    surfaces: ["mini"],
    category: "feature-development",
    description:
      "Auto-discovered via zero-cost AST export diff between classic/checks.ts and mini/checks.ts to expose _slugify parity on Zod Mini.",
    summary:
      "Synthesized automatically by quinox discover after scanning live Zod v4.6.7 source files and identifying that _slugify is exported on classic/checks.ts but missing from mini/checks.ts.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    validatedAt: "2026-12-06T13:01:23.027Z",
    harborLintErrors: 0,
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.3333,
    mutationStrength: "strong",
    regressionPassed: 225,
    regressionTotal: 225,
    featurePassed: 6,
    featureTotal: 6,
    mutationFeaturePassed: 2,
    durations: {
      nop: "64.0s",
      oracle: "65.1s",
      mutation: "64.0s",
      nopSec: 64.0,
      oracleSec: 65.1,
      mutationSec: 64.0,
    },
    mutationNote:
      "Dynamic semantic mutation control alters slugify normalization on the mini check wrapper (2/6 feature tests pass; all 225 regressions remain green).",
    status: "ready",
    changedFiles: ["packages/zod/src/v4/mini/checks.ts"],
    featureTestFile: "packages/zod/src/v4/mini/tests/mini-parity-slugify.test.ts",
    artifacts: [
      "instruction.md",
      "task.toml",
      "environment/Dockerfile",
      "solution/solve.sh",
      "solution/reference.patch",
      "tests/test.sh",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
    ],
    requirements: [
      "Re-export _slugify as slugify from packages/zod/src/v4/mini/checks.ts matching packages/zod/src/v4/classic/checks.ts.",
      "Ensure zm.string().check(zm.slugify()) transforms text consistently with z.string().slugify().",
      "Maintain full TypeScript declaration emission under nub run build.",
    ],
    acceptanceCriteria: [
      "zm.slugify is exported from zod/v4-mini and produces identical slug output to classic z.slugify().",
      "Composes cleanly with other zm.string() checks and z.compile().",
      "All 225 existing mini regression tests pass without changes.",
    ],
    edgeCases: [
      "Leading/trailing punctuation and mixed-case Unicode characters normalize deterministically.",
      "Empty strings pass through cleanly as \"\".",
    ],
    nonGoals: [
      "Do not modify core _slugify semantics or classic exports.",
      "Do not touch packages/zod/src/v3.",
    ],
  },
  {
    id: "zod-number-clamp",
    title: "Number Clamp Overwrite",
    shortTitle: "ZodNumber.clamp(min, max)",
    type: "dynamic",
    family: "number-overwrite",
    subsystem: "Numeric Overwrite Transform",
    difficulty: "medium",
    surface: "v4 core + classic + mini",
    surfaces: ["core", "classic", "mini"],
    category: "feature-development",
    description:
      "Dynamically synthesized numeric range clamping overwrite check (_clamp / ZodNumber.clamp(min, max)) normalizing -0 to 0 and validating bounds.",
    summary:
      "Synthesized automatically by quinox run --mode dynamic after verifying _clamp and ZodNumber.clamp are absent upstream. Clamps parsed numeric values into an inclusive [min, max] interval with strict bound validation and -0 normalization.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    validatedAt: "2026-12-06T13:01:23.027Z",
    harborLintErrors: 0,
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.5556,
    mutationStrength: "moderate",
    regressionPassed: 156,
    regressionTotal: 156,
    featurePassed: 9,
    featureTotal: 9,
    mutationFeaturePassed: 5,
    durations: {
      nop: "45.0s",
      oracle: "61.8s",
      mutation: "61.1s",
      nopSec: 45.0,
      oracleSec: 61.8,
      mutationSec: 61.1,
    },
    mutationNote:
      "Skips lower-bound clamping and -0 normalization inside _clamp while still clamping upper bounds cleanly (5/9 feature tests pass).",
    status: "ready",
    changedFiles: [
      "packages/zod/src/v4/core/api.ts",
      "packages/zod/src/v4/classic/checks.ts",
      "packages/zod/src/v4/classic/schemas.ts",
      "packages/zod/src/v4/mini/checks.ts",
    ],
    featureTestFile: "packages/zod/src/v4/classic/tests/number-clamp.test.ts",
    artifacts: [
      "instruction.md",
      "task.toml",
      "environment/Dockerfile",
      "solution/solve.sh",
      "solution/reference.patch",
      "tests/test.sh",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
    ],
    requirements: [
      "Add _clamp(min, max) overwrite check in core/api.ts validating finite bounds with min <= max.",
      "Clamp values below min to min, above max to max, and normalize -0 via Object.is(clamped, -0) ? 0 : clamped.",
      "Re-export clamp in classic/checks.ts and mini/checks.ts, and add .clamp(min, max) on ZodNumber in classic/schemas.ts.",
    ],
    acceptanceCriteria: [
      "z.number().clamp(0, 100).parse(-12) returns 0 and .parse(180) returns 100.",
      "z.number().clamp(-10, 10).parse(-0) returns +0 (Object.is === true).",
      "Invalid bounds (min > max or NaN) throw an Error at schema construction time.",
      "Works across classic, mini, and z.compile().",
    ],
    edgeCases: [
      "Equal bounds clamp(5, 5) return 5 for all finite inputs.",
      "Negative zero (-0) normalizes to positive 0.",
    ],
    nonGoals: [
      "Do not modify packages/zod/src/v3.",
      "Do not coerce non-numeric strings into numbers.",
    ],
  },
  {
    id: "zod-format-semver",
    title: "String Format: semver",
    shortTitle: "z.semver() / zm.semver()",
    type: "dynamic",
    family: "string-format",
    subsystem: "String Format & Regex Registry",
    difficulty: "small",
    surface: "v4 core + classic + mini",
    surfaces: ["core", "classic", "mini"],
    category: "feature-development",
    description:
      "Dynamically synthesized Semantic Versioning 2.0.0 string format validator adding regexes.semver and top-level z.semver() / zm.semver() helpers.",
    summary:
      "Synthesized automatically by quinox run --mode dynamic after verifying regexes.semver and z.semver() are absent from core/regexes.ts, classic, and mini.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    validatedAt: "2026-12-06T13:01:23.027Z",
    harborLintErrors: 0,
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.3333,
    mutationStrength: "strong",
    regressionPassed: 66,
    regressionTotal: 66,
    featurePassed: 6,
    featureTotal: 6,
    mutationFeaturePassed: 2,
    durations: {
      nop: "42.4s",
      oracle: "73.5s",
      mutation: "65.5s",
      nopSec: 42.4,
      oracleSec: 73.5,
      mutationSec: 65.5,
    },
    mutationNote:
      "Dynamic semantic mutation relaxes SemVer 2.0.0 prerelease/leading-zero validation rules so malformed version strings falsely pass (2/6 feature tests pass).",
    status: "ready",
    changedFiles: [
      "packages/zod/src/v4/core/regexes.ts",
      "packages/zod/src/v4/classic/schemas.ts",
      "packages/zod/src/v4/mini/schemas.ts",
    ],
    featureTestFile: "packages/zod/src/v4/classic/tests/format-semver.test.ts",
    artifacts: [
      "instruction.md",
      "task.toml",
      "environment/Dockerfile",
      "solution/solve.sh",
      "solution/reference.patch",
      "tests/test.sh",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
    ],
    requirements: [
      "Export a strict Semantic Versioning 2.0.0 regular expression as regexes.semver in packages/zod/src/v4/core/regexes.ts.",
      "Expose top-level z.semver() and zm.semver() format helpers across classic and mini surfaces.",
      "Reject leading zeros in numeric identifiers, missing patch numbers, and v-prefixed strings.",
    ],
    acceptanceCriteria: [
      "z.semver().parse(\"1.2.3\"), \"1.0.0-alpha.1\", and \"2.4.0+build.123\" succeed.",
      "\"01.2.3\", \"v1.2.3\", and \"1.2\" fail with structured invalid_format issues.",
      "zm.semver() behaves identically in zod/v4-mini.",
    ],
    edgeCases: [
      "Combined prerelease and build metadata (e.g. 1.0.0-rc.1+exp.sha.5114f85) pass strictly.",
      "Empty trailing hyphen or dot segments fail validation.",
    ],
    nonGoals: [
      "Do not modify packages/zod/src/v3.",
      "Do not accept loose npm semver ranges like ^1.2.3.",
    ],
  },
];

export const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: "inspect",
    step: "01",
    name: "Inspect",
    command: "quinox inspect --repo ../zod-repo --out runs/inspect",
    tagline: "Verify exact Git identity before touching a single line.",
    description:
      "Validates .git integrity, pins git rev-parse HEAD, checks worktree cleanliness, detects nub@0.8.3 and Vitest configs, strips embedded credentials from origin URLs, and maps Zod v3 / v4 core / classic / mini boundaries.",
    emits: ["runs/inspect/repository.json", "runs/inspect/repository-map.json"],
    guarantees: [
      "Pins exact 40-char commit SHA (b500a2ee...)",
      "Rejects dirty trees unless --allow-dirty is explicit",
      "Sanitizes Git remote credentials (CWE-522 guard)",
    ],
    terminalLines: [
      "$ quinox inspect --repo ../zod-repo --out runs/inspect",
      "Repository   https://github.com/colinhacks/zod",
      "Base Commit  b500a2ee95134f81d74da7911d7378dd2853d042 (v4.6.7)",
      "Toolchain    nub@0.8.3 · Node >= 24 · Vitest + compile-mode",
      "Worktree     clean (0 modified, 0 untracked)",
      "✓ Wrote runs/inspect/repository.json & repository-map.json",
    ],
  },
  {
    id: "discover",
    step: "02",
    name: "Discover & Plan",
    command: "quinox plan --repo ../zod-repo --include-dynamic --out runs/plan",
    tagline: "Zero-cost AST scanning + upstream absence verification.",
    description:
      "Scans live Zod exports to surface classic/mini parity gaps and missing format/overwrite helpers at $0 API cost, verifies every candidate is absent upstream, slices verbatim edit anchors, and scores a 6-dimension rubric (>= 10/12).",
    emits: ["runs/discover/discovered-opportunities.json", "runs/plan/candidates.json"],
    guarantees: [
      "Zero paid LLM API calls during source discovery",
      "0 upstream conflicts across all 8 verified candidates",
      "Edit anchors verified byte-for-byte against live tree",
    ],
    terminalLines: [
      "$ quinox plan --repo ../zod-repo --include-dynamic --out runs/plan",
      "Scanning packages/zod/src/v4/{core,classic,mini}...",
      "Curated blueprints verified upstream-absent: 5/5",
      "Dynamic AST opportunities discovered: 3/3 (parity, clamp, semver)",
      "Rubric gate (>= 10/12): 8/8 passed | Edit anchors: 8/8 valid",
      "✓ Wrote runs/plan/candidates.json",
    ],
  },
  {
    id: "synthesize",
    step: "03",
    name: "Worktree Synthesis",
    command: "quinox prepare-worktrees --repo ../zod-repo --task tasks/zod-array-unique",
    tagline: "Detached Git worktrees keep the target repo untouched.",
    description:
      "Spawns isolated detached worktrees for base, reference, and semantic mutation edits at the pinned commit. Captures raw unified diffs with strict LF endings and runs patch hygiene checks so zero lockfile or out-of-scope edits leak in.",
    emits: ["solution/reference.patch", "worktrees/{base,reference,mutation}"],
    guarantees: [
      "Zero edits to the user's primary Zod checkout",
      "Raw git diff capture preserves blank context lines",
      "Strict LF (\\n) line endings for Linux containers",
    ],
    terminalLines: [
      "$ quinox prepare-worktrees --repo ../zod-repo --task tasks/zod-array-unique",
      "Detached worktree [base]      -> b500a2ee (clean)",
      "Detached worktree [reference] -> 6 files patched (+162 / -3)",
      "Detached worktree [mutation]  -> semantic defect injected",
      "Patch hygiene: 0 lockfile edits · 0 v3 edits · 0 syntax leaks",
      "✓ Worktrees isolated and verified",
    ],
  },
  {
    id: "package",
    step: "04",
    name: "Harbor Packaging",
    command: "quinox generate --repo ../zod-repo --all --out tasks",
    tagline: "Self-contained Harbor 0.25.0 packages with zero leaks.",
    description:
      "Emits complete Harbor v1.4 task directories including instruction.md, task.toml, SHA-256 digest-pinned Dockerfiles, solve.sh, fail_to_pass.json, pass_to_pass.json, and isolated Vitest test suites. Verified via quinox validate-spec and harbor lint.",
    emits: [
      "task.toml & instruction.md",
      "environment/Dockerfile (SHA-256 pinned)",
      "tests/{test.sh,fail_to_pass.json,pass_to_pass.json}",
    ],
    guarantees: [
      "harbor lint exit code 0 with [] warnings across 8/8 tasks",
      "Zero solution patch leakage into instructions or containers",
      "Shared Docker layer cache makes rebuilds near-instant",
    ],
    terminalLines: [
      "$ quinox generate --repo ../zod-repo --all --out tasks",
      "Emitting Harbor 0.25.0 packages (schema v1.4)...",
      "  [lint: 0] tasks/zod-array-unique",
      "  [lint: 0] tasks/zod-error-path-filter",
      "  [lint: 0] tasks/zod-object-rename",
      "  [lint: 0] tasks/zod-registry-query",
      "  [lint: 0] tasks/zod-string-collapse-whitespace",
      "✓ 5 curated packages built and lint-clean",
    ],
  },
  {
    id: "validate",
    step: "05",
    name: "Container Validation",
    command: "quinox check --task tasks/zod-array-unique --repo ../zod-repo --mutate",
    tagline: "Three isolated Docker runs prove every test actually catches defects.",
    description:
      "Executes Harbor inside Linux containers for nop (expects 0.0 reward), oracle (expects 1.0 + nub run build), and a compiled semantic mutation (expects < 1.0 while keeping all regression suites green), writing auditable validation/report.json.",
    emits: ["validation/report.json", "docs/validation-summary.json"],
    guarantees: [
      "nop = 0.0 proves feature is absent on base commit",
      "oracle = 1.0 proves reference passes Vitest + compile-mode + tsc",
      "mutation < 1.0 proves tests catch subtle behavioral bugs",
    ],
    terminalLines: [
      "$ quinox check --task tasks/zod-array-unique --repo ../zod-repo --mutate",
      "harbor run -a nop      -> reward: 0.0000 (588/588 reg,  0/12 feat) [41.2s]",
      "harbor run -a oracle   -> reward: 1.0000 (588/588 reg, 12/12 feat) [58.6s]",
      "semantic mutation run  -> reward: 0.8333 (588/588 reg, 10/12 feat) [58.8s]",
      "✓ Overall status: READY -> tasks/zod-array-unique/validation/report.json",
    ],
  },
];

export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: "clone",
    number: 1,
    title: "Clone Quinox & pinned Zod",
    estimate: "~30 sec",
    why: "Keep Quinox strictly outside the target repository so Zod's manifests and lockfiles remain untouched.",
    commands: {
      curated: `git clone https://github.com/LazarusEffect-dotcom/Quinox.git
git clone --branch v4.6.7 --depth 1 https://github.com/colinhacks/zod.git zod-repo`,
      dynamic: `git clone https://github.com/LazarusEffect-dotcom/Quinox.git
git clone --branch v4.6.7 --depth 1 https://github.com/colinhacks/zod.git zod-repo`,
      spec: `git clone https://github.com/LazarusEffect-dotcom/Quinox.git
git clone --branch v4.6.7 --depth 1 https://github.com/colinhacks/zod.git zod-repo`,
    },
    expectedOutput: {
      curated: `Cloning into 'Quinox'... done.
Note: switching to 'b500a2ee95134f81d74da7911d7378dd2853d042'.`,
      dynamic: `Cloning into 'Quinox'... done.
Note: switching to 'b500a2ee95134f81d74da7911d7378dd2853d042'.`,
      spec: `Cloning into 'Quinox'... done.
Note: switching to 'b500a2ee95134f81d74da7911d7378dd2853d042'.`,
    },
    milestone: "Pinned target repository ready at v4.6.7 (b500a2ee)",
  },
  {
    id: "build",
    number: 2,
    title: "Build, test & link the CLI",
    estimate: "~15 sec",
    why: "Compile the zero-runtime-dependency TypeScript harness, verify all 13 unit tests, and expose `quinox` globally on PATH.",
    commands: {
      curated: `cd Quinox
npm install && npm run typecheck && npm run build && npm test && npm link`,
      dynamic: `cd Quinox
npm install && npm run typecheck && npm run build && npm test && npm link`,
      spec: `cd Quinox
npm install && npm run typecheck && npm run build && npm test && npm link`,
    },
    expectedOutput: {
      curated: `ℹ tests 13 | pass 13 | fail 0
added 1 package in 2s -> quinox@1.0.0 linked`,
      dynamic: `ℹ tests 13 | pass 13 | fail 0
added 1 package in 2s -> quinox@1.0.0 linked`,
      spec: `ℹ tests 13 | pass 13 | fail 0
added 1 package in 2s -> quinox@1.0.0 linked`,
    },
    milestone: "`quinox --version` resolves globally with 13/13 tests green",
  },
  {
    id: "generate",
    number: 3,
    title: "Run the automated factory",
    estimate: "~10 sec",
    why: "Execute inspect -> plan -> generate -> validate-spec in one deterministic command for your chosen workflow.",
    commands: {
      curated: `quinox run --repo ../zod-repo --mode curated --out runs/curated-pipeline`,
      dynamic: `quinox run --repo ../zod-repo --mode dynamic --limit 3 --out runs/dynamic-pipeline`,
      spec: `quinox run --repo ../zod-repo --spec custom-spec.json --out runs/custom-pipeline`,
    },
    expectedOutput: {
      curated: `[1/4] inspect: colinhacks/zod@b500a2ee (clean)
[2/4] plan: 5 curated blueprints verified upstream-absent
[3/4] generate: 5 Harbor 0.25.0 packages written
[4/4] validate-spec: 5/5 passed (harbor lint: 0 errors)`,
      dynamic: `[1/4] inspect: colinhacks/zod@b500a2ee (clean)
[2/4] discover+plan: 3 live AST opportunities synthesized ($0)
[3/4] generate: slugify parity, number-clamp, format-semver
[4/4] validate-spec: 3/3 passed (harbor lint: 0 errors)`,
      spec: `[1/4] inspect: colinhacks/zod@b500a2ee (clean)
[2/4] spec: validated declarative JSON contract
[3/4] generate: synthesized Harbor 0.25.0 task + semantic mutation
[4/4] validate-spec: 1/1 passed (harbor lint: 0 errors)`,
    },
    milestone: "Harbor 0.25.0 task directories emitted and lint-clean",
  },
  {
    id: "verify",
    number: 4,
    title: "Verify in Docker & publish blind",
    estimate: "~2.5 min/task",
    why: "Run isolated Harbor containers for nop (0.0), oracle (1.0), and semantic mutation (< 1.0), then optionally publish without leaking reference patches.",
    commands: {
      curated: `quinox check --task runs/curated-pipeline/zod-array-unique --repo ../zod-repo --mutate
quinox publish --task runs/curated-pipeline/zod-array-unique --url http://localhost:3000 --dry-run`,
      dynamic: `quinox check-all --tasks-dir runs/dynamic-pipeline --repo ../zod-repo --mutate
quinox publish --task runs/dynamic-pipeline/zod-number-clamp --url http://localhost:3000 --dry-run`,
      spec: `quinox check --task runs/custom-pipeline/<task-id> --repo ../zod-repo --spec custom-spec.json --mutate
quinox publish --task runs/custom-pipeline/<task-id> --url http://localhost:3000 --dry-run`,
    },
    expectedOutput: {
      curated: `nop: 0.0 | oracle: 1.0 | mutation: 0.8333 -> READY
Dry-run payload prepared (solution/reference.patch withheld)`,
      dynamic: `3/3 tasks READY -> validation-summary.json written
Dry-run payload prepared (solution/reference.patch withheld)`,
      spec: `nop: 0.0 | oracle: 1.0 | mutation: < 1.0 -> READY
Dry-run payload prepared (solution/reference.patch withheld)`,
    },
    milestone: "Auditable validation/report.json verified in Docker",
  },
];

export const CLI_COMMANDS: CliCommand[] = [
  {
    id: "run",
    command: "quinox run",
    group: "factory",
    shortDescription: "End-to-end automated pipeline orchestrator",
    description:
      "Runs the complete sequence (inspect -> discover/plan -> generate -> validate-spec -> optional check --mutate) and prints a structured summary.",
    example:
      "quinox run --repo ../zod-repo --mode dynamic --limit 3 --out runs/dynamic-verify --check --mutate",
    flags: [
      "--repo <path>",
      "--mode <curated|dynamic|all>",
      "--limit <n>",
      "--spec <file>",
      "--out <dir>",
      "--check",
      "--mutate",
      "--json",
    ],
    flagSpecs: [
      {
        name: "repo",
        syntax: "--repo",
        type: "string",
        required: true,
        defaultValue: "../zod-repo",
        description: "Path to pinned colinhacks/zod Git checkout",
      },
      {
        name: "mode",
        syntax: "--mode",
        type: "enum",
        defaultValue: "curated",
        options: ["curated", "dynamic", "all"],
        description: "Blueprint source mode",
      },
      {
        name: "limit",
        syntax: "--limit",
        type: "integer",
        defaultValue: "3",
        description: "Max dynamic tasks to synthesize (positive integer)",
      },
      {
        name: "out",
        syntax: "--out",
        type: "string",
        defaultValue: "runs/pipeline",
        description: "Output directory for generated artifacts",
      },
      {
        name: "check",
        syntax: "--check",
        type: "boolean",
        defaultValue: true,
        description: "Run Harbor Docker nop + oracle validation",
      },
      {
        name: "mutate",
        syntax: "--mutate",
        type: "boolean",
        defaultValue: true,
        description: "Include semantic mutation negative control",
      },
      {
        name: "json",
        syntax: "--json",
        type: "boolean",
        defaultValue: false,
        description: "Emit machine-readable JSON summary",
      },
    ],
    sampleOutput: `Quinox v1.0.0 — Automated Task Factory
[1/5] inspect: colinhacks/zod@b500a2ee (v4.6.7, clean)
[2/5] plan: 3 dynamic opportunities verified upstream-absent
[3/5] generate: 3 Harbor 0.25.0 packages written to runs/dynamic-verify
[4/5] validate-spec: 3/3 passed (harbor lint: 0 errors)
[5/5] check --mutate: 3/3 ready (nop=0.0, oracle=1.0, mutation<1.0)`,
  },
  {
    id: "inspect",
    command: "quinox inspect",
    group: "factory",
    shortDescription: "Verify commit SHA, cleanliness & repo map",
    description:
      "Verifies .git, git rev-parse HEAD, clean worktree state, manifests, nub@0.8.3, strips remote credentials, and writes repository.json + repository-map.json.",
    example: "quinox inspect --repo ../zod-repo --out runs/inspect",
    flags: ["--repo <path>", "--out <dir>", "--allow-dirty"],
    flagSpecs: [
      {
        name: "repo",
        syntax: "--repo",
        type: "string",
        required: true,
        defaultValue: "../zod-repo",
        description: "Target Zod checkout directory",
      },
      {
        name: "out",
        syntax: "--out",
        type: "string",
        defaultValue: "runs/inspect",
        description: "Directory for JSON inspection output",
      },
      {
        name: "allow-dirty",
        syntax: "--allow-dirty",
        type: "boolean",
        defaultValue: false,
        description: "Permit inspection on an uncommitted working tree",
      },
    ],
    sampleOutput: `Repository: https://github.com/colinhacks/zod
Base Commit: b500a2ee95134f81d74da7911d7378dd2853d042 (verified)
Package: zod@4.6.7 | Manager: nub@0.8.3 | Worktree: clean
Emitted: runs/inspect/repository.json, runs/inspect/repository-map.json`,
  },
  {
    id: "discover",
    command: "quinox discover",
    group: "factory",
    shortDescription: "Zero-cost AST scan for live feature opportunities",
    description:
      "Scans live Zod v4 source files without external LLM APIs to detect classic/mini parity gaps and synthesize candidate dynamic feature tasks.",
    example: "quinox discover --repo ../zod-repo --out runs/discover --limit 5",
    flags: ["--repo <path>", "--out <dir>", "--limit <n>"],
    flagSpecs: [
      {
        name: "repo",
        syntax: "--repo",
        type: "string",
        required: true,
        defaultValue: "../zod-repo",
        description: "Target Zod checkout directory",
      },
      {
        name: "out",
        syntax: "--out",
        type: "string",
        defaultValue: "runs/discover",
        description: "Output folder for discovered-opportunities.json",
      },
      {
        name: "limit",
        syntax: "--limit",
        type: "integer",
        defaultValue: "5",
        description: "Maximum opportunities to emit",
      },
    ],
    sampleOutput: `Scanned packages/zod/src/v4 (core, classic, mini)
Detected opportunities ($0 AST analyzer):
  1. zod-mini-parity-slugify (surface-parity)
  2. zod-number-clamp (number-overwrite)
  3. zod-format-semver (string-format)
Emitted: runs/discover/discovered-opportunities.json`,
  },
  {
    id: "plan",
    command: "quinox plan",
    group: "factory",
    shortDescription: "Verify upstream absence & score 6-point rubric",
    description:
      "Verifies candidate features do not exist upstream, validates verbatim source edit anchors, scores the 6-dimension rubric, and emits candidates.json.",
    example: "quinox plan --repo ../zod-repo --include-dynamic --out runs/plan",
    flags: ["--repo <path>", "--out <dir>", "--include-dynamic", "--dynamic", "--limit <n>"],
    flagSpecs: [
      {
        name: "repo",
        syntax: "--repo",
        type: "string",
        required: true,
        defaultValue: "../zod-repo",
        description: "Target Zod checkout directory",
      },
      {
        name: "out",
        syntax: "--out",
        type: "string",
        defaultValue: "runs/plan",
        description: "Output directory for candidates.json",
      },
      {
        name: "include-dynamic",
        syntax: "--include-dynamic",
        type: "boolean",
        defaultValue: true,
        description: "Combine curated blueprints with live AST discoveries",
      },
      {
        name: "limit",
        syntax: "--limit",
        type: "integer",
        defaultValue: "8",
        description: "Optional cap on planned candidates",
      },
    ],
    sampleOutput: `Verified 8 candidates against b500a2ee95134f81d74da7911d7378dd2853d042
Upstream conflicts: 0 | Edit anchors valid: 8/8 | Rubric pass: 8/8
Emitted: runs/plan/candidates.json`,
  },
  {
    id: "generate",
    command: "quinox generate",
    group: "factory",
    shortDescription: "Synthesize Harbor 0.25.x packages in worktrees",
    description:
      "Generates Harbor 0.25.x task directories from curated blueprints, dynamic discovery, or declarative JSON specs using isolated detached Git worktrees.",
    example: "quinox generate --repo ../zod-repo --all --out tasks",
    flags: ["--repo <path>", "--task-id <id>", "--all", "--dynamic", "--spec <file>", "--out <dir>"],
    flagSpecs: [
      {
        name: "repo",
        syntax: "--repo",
        type: "string",
        required: true,
        defaultValue: "../zod-repo",
        description: "Target Zod checkout directory",
      },
      {
        name: "task-id",
        syntax: "--task-id",
        type: "enum",
        defaultValue: "zod-array-unique",
        options: [
          "zod-array-unique",
          "zod-error-path-filter",
          "zod-object-rename",
          "zod-registry-query",
          "zod-string-collapse-whitespace",
        ],
        description: "Generate a single curated task by ID (or omit when using --all)",
      },
      {
        name: "all",
        syntax: "--all",
        type: "boolean",
        defaultValue: false,
        description: "Generate all 5 curated tasks",
      },
      {
        name: "out",
        syntax: "--out",
        type: "string",
        defaultValue: "tasks",
        description: "Output directory for Harbor task packages",
      },
    ],
    sampleOutput: `Generating Harbor 0.25.0 task packages...
  [ready] tasks/zod-array-unique
  [ready] tasks/zod-error-path-filter
  [ready] tasks/zod-object-rename
  [ready] tasks/zod-registry-query
  [ready] tasks/zod-string-collapse-whitespace`,
  },
  {
    id: "validate-spec",
    command: "quinox validate-spec",
    group: "factory",
    shortDescription: "Check Harbor schema, LF endings & zero leaks",
    description:
      "Validates required Harbor 0.25.x files, [metadata].base_commit, LF endings on shell scripts, zero solution/test leaks, JSON validity, and runs harbor lint.",
    example: "quinox validate-spec --task tasks/zod-array-unique",
    flags: ["--task <task-dir>"],
    flagSpecs: [
      {
        name: "task",
        syntax: "--task",
        type: "string",
        required: true,
        defaultValue: "tasks/zod-array-unique",
        description: "Path to generated Harbor task directory",
      },
    ],
    sampleOutput: `Spec validation: tasks/zod-array-unique
  base_commit: b500a2ee95134f81d74da7911d7378dd2853d042 ✓
  LF endings (.sh / .patch): verified ✓
  solution leak check: 0 violations ✓
  harbor lint: exit 0 ([]) ✓`,
  },
  {
    id: "check",
    command: "quinox check",
    group: "factory",
    shortDescription: "Execute Docker nop, oracle & mutation matrix",
    description:
      "Executes harbor run for nop (expects 0.0), oracle (expects 1.0), and optional semantic mutation (expects < 1.0) inside Linux containers, writing validation/report.json.",
    example: "quinox check --task tasks/zod-array-unique --repo ../zod-repo --mutate",
    flags: ["--task <task-dir>", "--repo <path>", "--out <dir>", "--mutate", "--spec <file>"],
    flagSpecs: [
      {
        name: "task",
        syntax: "--task",
        type: "string",
        required: true,
        defaultValue: "tasks/zod-array-unique",
        description: "Path to Harbor task package",
      },
      {
        name: "repo",
        syntax: "--repo",
        type: "string",
        defaultValue: "../zod-repo",
        description: "Zod checkout path (required for --mutate)",
      },
      {
        name: "out",
        syntax: "--out",
        type: "string",
        defaultValue: "runs/check",
        description: "Harbor job logs directory",
      },
      {
        name: "mutate",
        syntax: "--mutate",
        type: "boolean",
        defaultValue: true,
        description: "Run semantic mutation negative control",
      },
    ],
    sampleOutput: `harbor run -p tasks/zod-array-unique -a nop    -> reward: 0.0 (588/588 reg, 0/12 feat) [41.2s]
harbor run -p tasks/zod-array-unique -a oracle -> reward: 1.0 (588/588 reg, 12/12 feat) [58.6s]
semantic mutation control                      -> reward: 0.8333 (588/588 reg, 10/12 feat) [58.8s]
Status: ready -> tasks/zod-array-unique/validation/report.json`,
  },
  {
    id: "connect",
    command: "quinox connect",
    group: "website",
    shortDescription: "Save remote website URL (zero secrets on disk)",
    description:
      "Connects the CLI to a Quinox website endpoint (~/.quinox/config.json, mode 0o600). Enforces HTTPS (HTTP allowed for localhost only) and stores only the env var name, never the token.",
    example: "quinox connect --url http://localhost:3000 --api-key-env QUINOX_API_KEY",
    flags: ["--url <https://...>", "--api-key-env <VAR>"],
    flagSpecs: [
      {
        name: "url",
        syntax: "--url",
        type: "string",
        required: true,
        defaultValue: "http://localhost:3000",
        description: "HTTPS endpoint URL (or http://localhost for local dev)",
      },
      {
        name: "api-key-env",
        syntax: "--api-key-env",
        type: "string",
        defaultValue: "QUINOX_API_KEY",
        description: "Environment variable name holding Bearer token",
      },
    ],
    sampleOutput: `Connected Quinox CLI to http://localhost:3000
Config written: ~/.quinox/config.json (0600)
Auth token env: QUINOX_API_KEY (value never stored on disk)`,
  },
  {
    id: "publish",
    command: "quinox publish",
    group: "website",
    shortDescription: "Upload blind-evaluation payload to POST /api/v1/tasks",
    description:
      "Uploads a validated Harbor task package to POST <endpoint>/api/v1/tasks using schema quinox.task.v1. Omits solution/reference.patch by default to preserve blind benchmark integrity.",
    example: "quinox publish --task tasks/zod-array-unique --url http://localhost:3000 --dry-run",
    flags: ["--task <task-dir>", "--url <https://...>", "--dry-run", "--include-solution"],
    flagSpecs: [
      {
        name: "task",
        syntax: "--task",
        type: "string",
        required: true,
        defaultValue: "tasks/zod-array-unique",
        description: "Validated task directory to publish",
      },
      {
        name: "url",
        syntax: "--url",
        type: "string",
        defaultValue: "http://localhost:3000",
        description: "Override saved endpoint URL",
      },
      {
        name: "dry-run",
        syntax: "--dry-run",
        type: "boolean",
        defaultValue: true,
        description: "Inspect payload locally without sending HTTP request",
      },
      {
        name: "include-solution",
        syntax: "--include-solution",
        type: "boolean",
        defaultValue: false,
        description: "Explicitly include solution/reference.patch (disables blind mode)",
      },
    ],
    sampleOutput: `Dry-run payload prepared for tasks/zod-array-unique (schema: quinox.task.v1)
Target: POST http://localhost:3000/api/v1/tasks
Included: taskToml, instructionMd, tests/{failToPass,passToPass}, validationReport
Excluded: solution/reference.patch (blind evaluation protection active)`,
  },
  {
    id: "status",
    command: "quinox status",
    group: "website",
    shortDescription: "Inspect CLI version & connection state",
    description:
      "Reports installed Quinox CLI version, saved website endpoint URL, and whether the configured API token environment variable is currently set (never printing its value).",
    example: "quinox status",
    flags: [],
    flagSpecs: [],
    sampleOutput: `Quinox CLI: v1.0.0
Connected URL: http://localhost:3000
Token Env: QUINOX_API_KEY (set — value redacted)`,
  },
];

export const ENGINEERING_FIXES: EngineeringFix[] = [
  {
    id: "diff-blank-lines",
    category: "Patch Integrity",
    title: "Git Diff Blank-Line Truncation",
    symptom:
      "runGitSync called .trimEnd() on unified git diff output, stripping trailing spaces on blank context lines and producing corrupt patches.",
    resolution:
      "Introduced runGitSyncRaw() exclusively for patch capture, preserving exact unified diff whitespace and strict LF endings.",
  },
  {
    id: "vitest-typecheck",
    category: "Test Isolation",
    title: "Vitest Typecheck Cross-Contamination in nop",
    symptom:
      "Staging the new feature test into /workspace before running pass_to_pass caused global tsc to exit 1 on baseline nop runs.",
    resolution:
      "Updated buildTestSh() to execute pass_to_pass regression suites strictly before staging fail_to_pass feature tests.",
  },
  {
    id: "strict-mutation-tsc",
    category: "Type Safety",
    title: "Strict noUnusedParameters in Semantic Mutations",
    symptom:
      "Zod's tsconfig enables noUnusedLocals and noUnusedParameters, turning naive mutations into compile crashes instead of behavioral tests.",
    resolution:
      "Engineered all 8 semantic mutations to compile cleanly under strict tsc while subtly altering runtime behavior.",
  },
  {
    id: "zshy-type-variance",
    category: "Build Compatibility",
    title: "Declaration Build Variance in array-unique & object-rename",
    symptom:
      "zshy CJS + ESM + .d.ts builds rejected unconstrained generic variance on $ZodCheckUnique and mapped Rename<Shape, M>.",
    resolution:
      "Refined constructor variance and conditional type inference so nub run build passes zero-warning across CJS and ESM.",
  },
  {
    id: "weakref-compat",
    category: "Backwards Compat",
    title: "ES2020 WeakRef & _idmap Compatibility in registry-query",
    symptom:
      "Direct WeakRef<Schema> failed ES2020 lib checks and existing tests read reg._idmap.get(...) directly.",
    resolution:
      "Adopted a structural WeakRef-compatible interface backed by globalThis.WeakRef while preserving _idmap as Map<string, Schema>.",
  },
  {
    id: "coderabbit-security",
    category: "Security & Audit",
    title: "CodeRabbit CLI Review (20 Findings Remediated)",
    symptom:
      "Initial static audit flagged Dockerfile shell interpolation (CWE-78), raw URL credentials (CWE-522), and timeout cleanup gaps.",
    resolution:
      "Switched to exec-form RUN [\"git\", \"clone\", ...], stripped URL credentials, tightened reward guards, and added process-tree cleanup.",
  },
];

export const DOCKERFILE_SNIPPET = `FROM node:24.13.0-bookworm-slim@sha256:4660b1ca8b28d6d1906fd644abe34b2ed81d15434d26d845ef0aced307cf4b6f

ENV DEBIAN_FRONTEND=noninteractive
ENV PATH="/root/.nub/bin:\${PATH}"

RUN apt-get update -qq \\
    && apt-get install -y --no-install-recommends ca-certificates curl git patch bash \\
    && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL https://raw.githubusercontent.com/nubjs/nub/0ae8783f1f93763c56dfc827892cfb679e8a0a77/install.sh | bash -s -- 0.8.3

WORKDIR /workspace
RUN ["git", "clone", "https://github.com/colinhacks/zod.git", "/workspace"]
RUN git checkout b500a2ee95134f81d74da7911d7378dd2853d042 \\
    && test "$(git rev-parse HEAD)" = "b500a2ee95134f81d74da7911d7378dd2853d042"

RUN nub install --frozen-lockfile && nub run build`;

export function getTaskById(id: string): TaskPackage | undefined {
  return TASKS.find((task) => task.id === id);
}

export function getAggregateStats() {
  const totalTasks = TASKS.length;
  const curatedCount = TASKS.filter((t) => t.type === "curated").length;
  const dynamicCount = TASKS.filter((t) => t.type === "dynamic").length;
  const totalRegression = TASKS.reduce((acc, t) => acc + t.regressionTotal, 0);
  const totalFeature = TASKS.reduce((acc, t) => acc + t.featureTotal, 0);
  const avgMutation =
    TASKS.reduce((acc, t) => acc + t.mutationReward, 0) / totalTasks;
  const avgOracleSec =
    TASKS.reduce((acc, t) => acc + t.durations.oracleSec, 0) / totalTasks;

  return {
    totalTasks,
    curatedCount,
    dynamicCount,
    totalRegression,
    totalFeature,
    avgMutation: Number(avgMutation.toFixed(4)),
    avgOracleSec: Number(avgOracleSec.toFixed(1)),
  };
}

export function buildPublishPayload(
  task: TaskPackage,
  includeSolution: boolean
) {
  const basePayload = {
    schema: "quinox.task.v1" as const,
    taskId: task.id,
    baseCommit: task.baseCommit,
    taskToml: `version = "1.4"\n[task]\nname = "innodata-zod/${task.id}"\n[metadata]\ntask_id = "${task.id}"\nbase_commit = "${task.baseCommit}"\npackage_version = "4.6.7"\ndifficulty = "${task.difficulty}"`,
    instructionMd: `# Task: ${task.title}\n\n${task.summary}\n\n## Requirements\n${task.requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}`,
    tests: {
      failToPass: [task.featureTestFile],
      passToPass: [`${task.regressionTotal} pinned Zod v4 regression tests`],
    },
    validationReport: {
      overallStatus: task.status,
      harborVersion: PROJECT_META.harborVersion,
      harborLintErrors: task.harborLintErrors,
      nopReward: task.nopReward,
      oracleReward: task.oracleReward,
      mutationReward: task.mutationReward,
      regression: `${task.regressionPassed}/${task.regressionTotal}`,
      feature: `${task.featurePassed}/${task.featureTotal}`,
      validatedAt: task.validatedAt,
    },
  };

  if (includeSolution) {
    return {
      ...basePayload,
      solutionPatch: `diff --git a/${task.changedFiles[0]} b/${task.changedFiles[0]}\n--- a/${task.changedFiles[0]}\n+++ b/${task.changedFiles[0]}\n@@ reference patch included (--include-solution) @@`,
    };
  }

  return basePayload;
}
