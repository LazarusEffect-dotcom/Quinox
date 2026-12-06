# Implementation — Modules, Interfaces, and Execution

## 1. Recommended implementation language

Use TypeScript/Node.js for the harness because the target repository is TypeScript/Node-based. This is a harness design choice, not a requirement imposed by Zod.

Keep the harness outside the Zod monorepo. Do not add its dependencies to the Zod root `package.json`.

For the first version, use:
- Node.js child processes for Git and test commands;
- filesystem APIs for inspection and packaging;
- JSON for metadata/evidence;
- a schema validator for the harness's own package format only if needed.

Avoid introducing an LLM API dependency in the first milestone. First make a deterministic manual pipeline work.

## 2. Suggested directory structure

```text
zod-task-foundation/
  src/
    cli.ts
    types.ts
    inspect/
      repository.ts
      git.ts
      manifests.ts
      tests.ts
    planning/
      candidate.ts
      validator.ts
    authoring/
      task.ts
      prompt.ts
    reference/
      worktree.ts
      patch.ts
    validation/
      runner.ts
      feature.ts
      regression.ts
      negative-control.ts
      evidence.ts
    packaging/
      package.ts
      validate-package.ts
  templates/
    task-package.schema.json
    task-template.md
  prompts/
    task-authoring-prompt.md
  tasks/
  runs/
  package.json
  tsconfig.json
  README.md
```

## 3. Core data contracts

### RepositoryDescriptor

```ts
export type RepositoryDescriptor = {
  repositoryUrl: string;
  localPath: string;
  baseCommit: string;
  commitVerified: boolean;
  packageName: string;
  packageVersion: string;
  nodeVersion: string;
  packageManager: string;
  packageManagerVersion: string;
  workspaces: string[];
  inspectedAt: string;
};
```

### TaskCandidate

```ts
export type TaskCandidate = {
  id: string;
  title: string;
  targetPackage: string;
  sourcePaths: string[];
  relatedTestPaths: string[];
  behaviourToAdd: string;
  publicSurface: string[];
  compatibilityRisks: string[];
  difficulty: "small" | "medium" | "large";
  rationale: string;
  humanApproved: boolean;
};
```

### TaskSpec

```ts
export type TaskSpec = {
  id: string;
  title: string;
  baseCommit: string;
  summary: string;
  context: string;
  requirements: string[];
  acceptanceCriteria: string[];
  edgeCases: string[];
  nonGoals: string[];
  affectedPackages: string[];
  testCommands: string[];
  environment: {
    node: string;
    packageManager: string;
    packageManagerVersion: string;
  };
};
```

### CommandEvidence

```ts
export type CommandEvidence = {
  command: string[];
  cwd: string;
  startedAt: string;
  durationMs: number;
  exitCode: number | null;
  timedOut: boolean;
  stdoutPath: string;
  stderrPath: string;
  status: "passed" | "failed" | "timed_out" | "not_run";
};
```

## 4. CLI contract

Suggested commands:

```bash
zod-task inspect --repo ../zod
zod-task plan --repo ../zod
zod-task validate-spec --task tasks/ZOD-001
zod-task prepare-worktrees --task tasks/ZOD-001
zod-task apply-reference --task tasks/ZOD-001
zod-task check --task tasks/ZOD-001
zod-task package --task tasks/ZOD-001
```

The exact CLI parser is an implementation detail. The command names should remain stable once documented.

## 5. Execution pipeline

### Step A — Inspect

1. Verify path exists.
2. Run `git rev-parse HEAD`.
3. Run `git status --porcelain`.
4. Read root `package.json`, `.nvmrc`, `packages/zod/package.json`, `AGENTS.md`.
5. Enumerate source and test paths.
6. Save repository descriptor and map.

Hard fail if Git metadata is unavailable or the working tree is dirty, unless an explicit inspection-only mode is used.

### Step B — Plan

1. Read repository map.
2. Identify candidate source/test pairs.
3. Inspect actual symbols and neighbouring tests.
4. Draft a single feature proposal.
5. Score scope, testability, compatibility risk and deterministic behaviour.
6. Require human approval.

Never generate a feature solely from a guessed TODO or arbitrary API idea.

### Step C — Specify

1. Write task.md from the approved candidate.
2. Map every acceptance criterion to expected observable behaviour.
3. Define invalid input and edge behaviour.
4. State non-goals.
5. Validate metadata.
6. Freeze the task spec before writing the reference implementation.

### Step D — Reference

1. Create a clean worktree at `baseCommit`.
2. Implement feature in a separate reference worktree.
3. Add tests and docs as appropriate.
4. Run targeted tests.
5. Review diff.
6. Save `reference.patch`.

### Step E — Validate

Use three clean states:
- base state with new feature tests;
- reference state with new feature tests;
- negative-control state with intentionally missing/broken feature behaviour.

Record test results separately. Do not mix output from different worktrees.

### Step F — Package

1. Validate all required files exist.
2. Validate metadata schema.
3. Verify patch applies to base SHA.
4. Verify evidence is complete.
5. Produce deterministic archive.
6. Include reproduction instructions.

## 6. Task quality scoring

Use a transparent rubric; do not use an LLM's unverified numeric score as ground truth.

| Dimension | 0 | 1 | 2 |
|---|---|---|---|
| Clarity | ambiguous | mostly clear | precise |
| Scope | too broad | some risk | bounded |
| Testability | subjective | partly observable | deterministic |
| Repository fit | weak | plausible | grounded in code |
| Regression risk | unknown | identified | covered |
| Reproducibility | missing SHA/setup | partial | pinned and documented |

Suggested minimum: 10/12, with no zero in testability, repository fit, or reproducibility. Human reviewer can override with a written reason.

## 7. Security and isolation

- Run AI-generated code only in disposable worktrees/containers.
- Do not expose host secrets or credentials.
- Disable network access during tests unless the task explicitly requires it.
- Apply timeouts and resource limits.
- Never run package install scripts from untrusted agent patches without review.
- Do not run publish, release, or deployment commands.
- Keep the reference solution inaccessible to evaluated agents.
- Store logs and diffs for audit.

## 8. Practical note about Zod's own development workflow

The supplied repository guidance says:
- Nub v0.8.3 and Node 24+ are required.
- Use `nub install --frozen-lockfile`.
- Use `nub run build`.
- Use `nub run test` or `nub exec --node vitest run`.
- Tests must be TypeScript.
- Use Vitest.
- Do not bump package versions or run release workflows.
- Changes under `packages/zod/src` should consider runtime performance, memory consumption, and bundle size.

Follow the exact commands and conventions in the checked-out revision; the repository may evolve after the supplied snapshot.
