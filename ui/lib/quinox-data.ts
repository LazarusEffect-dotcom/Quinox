export interface TaskPackage {
  id: string;
  title: string;
  type: "curated" | "dynamic";
  family?: string;
  surface: string;
  category: string;
  description: string;
  baseCommit: string;
  nopReward: number;
  oracleReward: number;
  mutationReward: number;
  regressionPassed: number;
  regressionTotal: number;
  featurePassed: number;
  featureTotal: number;
  durations: {
    nop: string;
    oracle: string;
    mutation: string;
  };
  mutationNote: string;
  status: "ready";
  artifacts: string[];
}

export interface CliCommand {
  id: string;
  command: string;
  example: string;
  description: string;
  flags: string[];
  sampleOutput: string;
}

export const PROJECT_META = {
  name: "Quinox",
  cliName: "quinox",
  version: "1.0.0",
  tagline: "Automating the Creation of Real-World Coding Tasks.",
  description:
    "Quinox is an automated coding task factory that transforms real software repositories into structured, testable, and benchmark-ready feature-development tasks.",
  targetRepo: "https://github.com/colinhacks/zod",
  targetRepoShort: "colinhacks/zod",
  targetVersion: "v4.6.7",
  baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
  harborVersion: "0.25.0",
  nodeRequirement: ">= 24.0.0",
  testRunner: "Vitest",
};

export const TASKS: TaskPackage[] = [
  {
    id: "zod-array-unique",
    title: "Array Uniqueness Validation",
    type: "curated",
    surface: "v4 core + classic + mini",
    category: "feature-development",
    description:
      "Add first-class uniqueness validation ($ZodCheckUnique / z.unique() / ZodArray.unique()) with optional key selector, structured duplicate issues, and JSON Schema uniqueItems emission.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.8333,
    regressionPassed: 588,
    regressionTotal: 588,
    featurePassed: 12,
    featureTotal: 12,
    durations: { nop: "41.2s", oracle: "58.6s", mutation: "58.8s" },
    mutationNote:
      "Coerces non-null objects with String(keyVal) instead of structural _deepKey comparison (10/12 feature tests pass).",
    status: "ready",
    artifacts: [
      "instruction.md",
      "task.toml",
      "solution/reference.patch",
      "tests/array-unique.test.ts",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "environment/Dockerfile",
      "validation/report.json",
    ],
  },
  {
    id: "zod-error-path-filter",
    title: "Error Path Filtering & Grouping",
    type: "curated",
    surface: "v4 core + classic + mini",
    category: "feature-development",
    description:
      "Add structured error path filtering (filterError) and path-based grouping (groupErrorByPath) across nested union, key, and element issues.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.5556,
    regressionPassed: 249,
    regressionTotal: 249,
    featurePassed: 9,
    featureTotal: 9,
    durations: { nop: "45.4s", oracle: "61.0s", mutation: "57.9s" },
    mutationNote:
      "Skips nested invalid_union/invalid_key/invalid_element recursion in groupErrorByPath and returns empty error instead of null (5/9 pass).",
    status: "ready",
    artifacts: [
      "instruction.md",
      "task.toml",
      "solution/reference.patch",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "environment/Dockerfile",
      "validation/report.json",
    ],
  },
  {
    id: "zod-object-rename",
    title: "Object Schema Key Renaming",
    type: "curated",
    surface: "v4 core + classic",
    category: "feature-development",
    description:
      "Add ZodObject .rename() method and util.rename() with duplicate-target and unrenamed-key collision detection and full TypeScript type inference.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.7778,
    regressionPassed: 316,
    regressionTotal: 316,
    featurePassed: 9,
    featureTotal: 9,
    durations: { nop: "39.9s", oracle: "57.4s", mutation: "56.5s" },
    mutationNote:
      "Skips duplicate-target and unrenamed-key collision detection in util.rename() (7/9 feature tests pass).",
    status: "ready",
    artifacts: [
      "instruction.md",
      "task.toml",
      "solution/reference.patch",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "environment/Dockerfile",
      "validation/report.json",
    ],
  },
  {
    id: "zod-registry-query",
    title: "Registry Query & Metadata Lookup",
    type: "curated",
    surface: "v4 core",
    category: "feature-development",
    description:
      "Add queryable registry lookup with WeakRef-compatible tracking, stale ID cleanup on re-registration, and inherited metadata resolution.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.5556,
    regressionPassed: 60,
    regressionTotal: 60,
    featurePassed: 9,
    featureTotal: 9,
    durations: { nop: "39.3s", oracle: "56.1s", mutation: "58.7s" },
    mutationNote:
      "Skips stale id cleanup on re-registration and returns raw _map.get(schema) instead of this.get(schema) (5/9 pass).",
    status: "ready",
    artifacts: [
      "instruction.md",
      "task.toml",
      "solution/reference.patch",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "environment/Dockerfile",
      "validation/report.json",
    ],
  },
  {
    id: "zod-string-collapse-whitespace",
    title: "String Collapse Whitespace Transform",
    type: "curated",
    surface: "v4 core + classic + mini",
    category: "feature-development",
    description:
      "Add Unicode-aware whitespace collapsing transform with configurable trim option across v4 core, classic, and mini surfaces.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.3333,
    regressionPassed: 261,
    regressionTotal: 261,
    featurePassed: 9,
    featureTotal: 9,
    durations: { nop: "39.5s", oracle: "57.2s", mutation: "57.8s" },
    mutationNote:
      "Replaces only ASCII spaces (/ +/g) instead of Unicode whitespace (/\\s+/g) and always trims even when trim: false (3/9 pass).",
    status: "ready",
    artifacts: [
      "instruction.md",
      "task.toml",
      "solution/reference.patch",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "environment/Dockerfile",
      "validation/report.json",
    ],
  },
  {
    id: "zod-mini-parity-slugify",
    title: "Mini Surface Parity: slugify",
    type: "dynamic",
    family: "surface-parity",
    surface: "v4 mini (live diff)",
    category: "feature-development",
    description:
      "Dynamically synthesized from live classic/mini surface-parity analysis to expose slugify parity on Zod Mini.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.3333,
    regressionPassed: 225,
    regressionTotal: 225,
    featurePassed: 6,
    featureTotal: 6,
    durations: { nop: "64.0s", oracle: "65.1s", mutation: "64.0s" },
    mutationNote: "Dynamic semantic mutation control detected behavioral regression (2/6 feature tests pass).",
    status: "ready",
    artifacts: [
      "instruction.md",
      "task.toml",
      "solution/reference.patch",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "environment/Dockerfile",
    ],
  },
  {
    id: "zod-number-clamp",
    title: "Number Clamp Overwrite",
    type: "dynamic",
    family: "number-overwrite",
    surface: "v4 core + classic + mini",
    category: "feature-development",
    description:
      "Dynamically synthesized number-overwrite task adding bounded numeric clamping transform.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.5556,
    regressionPassed: 156,
    regressionTotal: 156,
    featurePassed: 9,
    featureTotal: 9,
    durations: { nop: "45.0s", oracle: "61.8s", mutation: "61.1s" },
    mutationNote: "Dynamic semantic mutation control detected behavioral regression (5/9 feature tests pass).",
    status: "ready",
    artifacts: [
      "instruction.md",
      "task.toml",
      "solution/reference.patch",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "environment/Dockerfile",
    ],
  },
  {
    id: "zod-format-semver",
    title: "String Format: semver",
    type: "dynamic",
    family: "string-format",
    surface: "v4 core + classic + mini",
    category: "feature-development",
    description:
      "Dynamically synthesized string-format task adding semantic version (SemVer) validation.",
    baseCommit: "b500a2ee95134f81d74da7911d7378dd2853d042",
    nopReward: 0.0,
    oracleReward: 1.0,
    mutationReward: 0.3333,
    regressionPassed: 66,
    regressionTotal: 66,
    featurePassed: 6,
    featureTotal: 6,
    durations: { nop: "42.4s", oracle: "73.5s", mutation: "65.5s" },
    mutationNote: "Dynamic semantic mutation control detected behavioral regression (2/6 feature tests pass).",
    status: "ready",
    artifacts: [
      "instruction.md",
      "task.toml",
      "solution/reference.patch",
      "tests/fail_to_pass.json",
      "tests/pass_to_pass.json",
      "environment/Dockerfile",
    ],
  },
];

export const CLI_COMMANDS: CliCommand[] = [
  {
    id: "run",
    command: "quinox run",
    example:
      "quinox run --repo ../zod-repo --mode dynamic --limit 3 --out runs/dynamic-verify --check --mutate",
    description:
      "Runs the full automated sequence end-to-end (inspect -> plan -> generate -> validate-spec -> optional check --mutate) and prints a summary.",
    flags: [
      "--repo <path>",
      "--mode <curated|dynamic|all>",
      "--limit <n>",
      "--spec <file>",
      "--out <dir>",
      "--check",
      "--mutate",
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
    example: "quinox inspect --repo ../zod-repo --out runs/inspect",
    description:
      "Verifies .git, git rev-parse HEAD, working-tree cleanliness, manifests, nub@0.8.3, sanitizes origin URLs, and emits repository.json + repository-map.json.",
    flags: ["--repo <path>", "--out <dir>", "--allow-dirty"],
    sampleOutput: `Repository: https://github.com/colinhacks/zod
Base Commit: b500a2ee95134f81d74da7911d7378dd2853d042 (verified)
Package: zod@4.6.7 | Manager: nub@0.8.3 | Worktree: clean
Emitted: runs/inspect/repository.json, runs/inspect/repository-map.json`,
  },
  {
    id: "discover",
    command: "quinox discover",
    example: "quinox discover --repo ../zod-repo --out runs/discover --limit 5",
    description:
      "Scans live Zod source files at zero cost to detect classic/mini parity gaps and synthesize new dynamic feature opportunities (discovered-opportunities.json).",
    flags: ["--repo <path>", "--out <dir>", "--limit <n>"],
    sampleOutput: `Scanned packages/zod/src/v4 (core, classic, mini)
Detected opportunities:
  - zod-mini-parity-slugify (surface-parity)
  - zod-number-clamp (number-overwrite)
  - zod-format-semver (string-format)
Emitted: runs/discover/discovered-opportunities.json`,
  },
  {
    id: "plan",
    command: "quinox plan",
    example: "quinox plan --repo ../zod-repo --include-dynamic --out runs/plan",
    description:
      "Verifies candidate features do not exist upstream, validates edit anchors, scores the 6-dimension rubric, and emits candidates.json.",
    flags: ["--repo <path>", "--out <dir>", "--include-dynamic", "--dynamic", "--limit <n>"],
    sampleOutput: `Verified 8 candidates against b500a2ee95134f81d74da7911d7378dd2853d042
Upstream conflicts: 0 | Edit anchors valid: 8/8
Emitted: runs/plan/candidates.json`,
  },
  {
    id: "generate",
    command: "quinox generate",
    example: "quinox generate --repo ../zod-repo --all --out tasks",
    description:
      "Generates Harbor 0.25.x task package(s) from curated blueprints, dynamic discovery, or a declarative --spec JSON file using isolated Git worktrees.",
    flags: ["--repo <path>", "--task-id <id>", "--all", "--dynamic", "--spec <file>", "--out <dir>"],
    sampleOutput: `Generating 5 Harbor 0.25.0 task packages...
  [ready] tasks/zod-array-unique
  [ready] tasks/zod-error-path-filter
  [ready] tasks/zod-object-rename
  [ready] tasks/zod-registry-query
  [ready] tasks/zod-string-collapse-whitespace`,
  },
  {
    id: "check",
    command: "quinox check --mutate",
    example: "quinox check --task tasks/zod-array-unique --repo ../zod-repo --mutate",
    description:
      "Executes harbor run for nop (expects 0.0), oracle (expects 1.0), and optional semantic mutation (expects < 1.0), writing validation/report.json.",
    flags: ["--task <task-dir>", "--repo <path>", "--out <dir>", "--mutate", "--spec <file>"],
    sampleOutput: `harbor run -p tasks/zod-array-unique -a nop    -> reward: 0.0 (588/588 reg, 0/12 feat) [41.2s]
harbor run -p tasks/zod-array-unique -a oracle -> reward: 1.0 (588/588 reg, 12/12 feat) [58.6s]
semantic mutation control                      -> reward: 0.8333 (588/588 reg, 10/12 feat) [58.8s]
Status: ready -> tasks/zod-array-unique/validation/report.json`,
  },
  {
    id: "publish",
    command: "quinox publish",
    example: "quinox publish --task tasks/zod-array-unique --dry-run",
    description:
      "Uploads a task package to POST <endpoint>/api/v1/tasks (omits solution/reference.patch unless --include-solution is set).",
    flags: ["--task <task-dir>", "--url <https://...>", "--dry-run", "--include-solution"],
    sampleOutput: `Dry-run payload prepared for tasks/zod-array-unique
Included: instruction.md, task.toml, tests/, environment/Dockerfile
Excluded: solution/reference.patch (blind evaluation mode)`,
  },
];

export const METRICS = [
  {
    value: "8 / 8",
    label: "Validated Task Packages",
    detail: "5 curated + 3 dynamic tasks ready in Harbor 0.25.0",
  },
  {
    value: "0.0 → 1.0",
    label: "Harbor Reward Matrix",
    detail: "100% pass on oracle, 0.0 on nop across all 8 tasks",
  },
  {
    value: "8 / 8",
    label: "Mutation Controls Caught",
    detail: "Semantic mutations score < 1.0 while keeping regressions green",
  },
  {
    value: "13 / 13",
    label: "CLI Unit Tests Passing",
    detail: "Verified with node --test, tsc --noEmit, and npm run build",
  },
];
