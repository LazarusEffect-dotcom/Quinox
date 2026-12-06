# Design — Zod AI Coding Task Foundation

## 1. Objective

Build one reusable strategy and toolchain for producing benchmark-ready feature-development tasks against the supplied Zod codebase.

Each task package must include:

- a clear, achievable feature request;
- an exact starting repository version;
- a reference implementation;
- feature tests that fail when the requested behaviour is absent or wrong;
- regression tests that protect existing behaviour;
- machine-readable validation evidence;
- instructions that can be handed unchanged to an AI coding system.

The framework should support multiple tasks without hardcoding itself to one Zod feature.

## 2. Target repository facts

The supplied snapshot identifies itself as the Zod repository. Its root `package.json` declares a `nub@0.8.3` package manager and workspaces under `packages/*`. `.nvmrc` contains `24`. `packages/zod/package.json` identifies the Zod package as version `4.6.7`.

The source layout includes:

- `packages/zod/src/v4/core`
- `packages/zod/src/v4/classic`
- `packages/zod/src/v4/mini`
- `packages/zod/src/v3`
- `packages/zod/src/locales`
- `packages/mini/src`
- `packages/integration`
- `packages/resolution`
- `packages/treeshake`
- `packages/tsc`

The root scripts include `build`, `test`, `test:compile`, `format:check`, `lint:check`, `check:comments`, and `check:circular`. Zod uses Vitest, and repository guidance says tests must be TypeScript.

**Revision integrity:** the ZIP contains no Git metadata. Its archive comment is `9758cb66f47e82328f80ca59974dad0707f9ed48`; treat this as a supplied archive marker until confirmed with a real clone and `git rev-parse HEAD`.

## 3. Architecture

```text
                    ┌──────────────────────────┐
                    │ Target repository + SHA  │
                    └────────────┬─────────────┘
                                 │
                    ┌────────────▼─────────────┐
                    │ 1. Repository Inspector  │
                    │ files, packages, scripts │
                    │ tests, version, commit   │
                    └────────────┬─────────────┘
                                 │ Repository map
                    ┌────────────▼─────────────┐
                    │ 2. Task Opportunity      │
                    │    Planner               │
                    │ scoped feature proposals │
                    └────────────┬─────────────┘
                                 │ Candidate
                    ┌────────────▼─────────────┐
                    │ 3. Task Specification    │
                    │ requirements, examples, │
                    │ acceptance criteria     │
                    └────────────┬─────────────┘
                                 │ Approved task
                    ┌────────────▼─────────────┐
                    │ 4. Reference Builder     │
                    │ isolated worktree/branch │
                    │ implementation + patch   │
                    └────────────┬─────────────┘
                                 │ Reference patch
                    ┌────────────▼─────────────┐
                    │ 5. Test Author           │
                    │ feature + regression +  │
                    │ type-level tests         │
                    └────────────┬─────────────┘
                                 │ Tests
                    ┌────────────▼─────────────┐
                    │ 6. Independent Checker   │
                    │ baseline, reference,    │
                    │ negative controls, lint │
                    └────────────┬─────────────┘
                                 │ Evidence
                    ┌────────────▼─────────────┐
                    │ 7. Package Publisher     │
                    │ task interface + bundle │
                    └──────────────────────────┘
```

## 4. Component responsibilities

### 4.1 Repository Inspector

Inputs: local repository path and optional expected commit.

Outputs:
- `repository.json`: URL, verified commit SHA, package version, snapshot timestamp, runtime/toolchain requirements.
- `repository-map.json`: packages, source roots, test roots, package exports, scripts.
- `baseline-report.json`: clean working tree status and baseline test/build results.

Must not infer a commit from a folder name or ZIP filename. Must call Git to verify it.

### 4.2 Task Opportunity Planner

Generate candidate tasks from actual code and tests, not generic feature ideas. Each candidate must identify:
- target package and source files;
- related existing tests;
- public API surface affected;
- expected compatibility impact;
- whether the task is suitable for classic, mini, core, v3, or another package;
- complexity and scope estimate;
- likely performance, memory, and bundle-size implications.

Reject proposals that are vague, require broad rewrites, duplicate an existing feature, or cannot be tested deterministically.

### 4.3 Task Specification Builder

Convert an approved candidate into a self-contained task:
- context and motivation;
- exact desired behaviour;
- API shape where necessary;
- input/output examples;
- error behaviour;
- edge cases;
- compatibility constraints;
- acceptance criteria;
- explicit non-goals.

Do not leak implementation details that would turn the task into a patch transcription. Do not leave essential behaviour implicit.

### 4.4 Reference Builder

Use a separate Git worktree or clean clone at the pinned base SHA. Implement the task in a dedicated reference branch. Save a minimal patch against the base SHA.

The reference implementation must follow repository conventions and avoid unrelated formatting or generated-file churn.

For non-trivial changes under `packages/zod/src`, consider all three repository-stated axes:
- runtime performance;
- memory consumption;
- bundle size.

Report measurements where the task meaningfully affects them. Do not invent benchmark numbers.

### 4.5 Test Author

Create TypeScript tests in the appropriate existing test area. Tests should cover:
- ordinary valid inputs;
- invalid inputs;
- boundaries and edge cases;
- synchronous/asynchronous behaviour if relevant;
- inferred TypeScript types when public types change;
- public entry points and package variants affected by the change.

Prefer focused tests over large redundant fixtures.

### 4.6 Independent Checker

The checker must validate in separate clean worktrees:
- **Base + task tests:** feature tests should fail for the intended reason.
- **Base + reference patch + tests:** feature and relevant regression tests should pass.
- **Reference patch + existing suite:** relevant regression suite must pass.
- **Negative control:** remove or deliberately break the new behaviour; at least one feature test must fail.
- **Build/type checks:** run the appropriate repository commands.
- **Patch hygiene:** no unrelated files, version bumps, release changes, or dependency changes unless explicitly approved.

A task is not benchmark-ready merely because the reference solution passes.

### 4.7 Package Publisher

Produce a package that follows the official supplied task interface. Until that interface is provided, use the proposed internal schema in `templates/task-package.schema.json` and keep the serializer replaceable.

## 5. Proposed task package layout

```text
tasks/
  <task-id>/
    task.md
    metadata.json
    reference.patch
    tests/
      feature.test.ts
      regression.test.ts
      type.test.ts              # only when type behaviour is relevant
    validation/
      baseline.json
      reference.json
      negative-control.json
      regression.json
      build.json
    README.md
```

Do not include the full repository inside every task package unless the official interface explicitly requires it. The pinned repository URL and commit SHA should identify the starting version.

## 6. Suggested harness layout

Keep this separate from Zod's package source:

```text
zod-task-foundation/
  src/
    cli.ts
    config/
      repository.ts
    inspect/
      git.ts
      manifests.ts
      source-map.ts
      test-map.ts
    planning/
      candidates.ts
      scope-check.ts
    authoring/
      task-spec.ts
      prompts.ts
    reference/
      worktree.ts
      patch.ts
    testing/
      commands.ts
      evidence.ts
      negative-control.ts
    packaging/
      schema.ts
      package-task.ts
  templates/
  prompts/
  tasks/
  runs/
  docs/
  package.json
  tsconfig.json
  README.md
```

The harness can be TypeScript/Node, but it must not modify the target Zod root workspace or its dependency lockfile. The initial MVP can use Node built-ins and `child_process` for Git/process execution. Avoid adding an LLM SDK until the manual pipeline works end-to-end.

## 7. Task quality rules

A task is acceptable only if:
- one primary feature is requested;
- acceptance criteria are observable;
- scope is feasible in the target repository;
- base commit is exact and reproducible;
- tests distinguish correct and incorrect behaviour;
- reference patch is minimal;
- existing relevant tests remain green;
- execution is deterministic and documented;
- task does not rely on network access during tests;
- no hidden dependency or undocumented environment setup is required.

## 8. Zod-specific guardrails

- Confirm whether the feature belongs in v4 core, classic, mini, v3 compatibility, or another workspace before coding.
- Do not casually implement schema-type-specific branching in shared parse paths. The supplied `AGENTS.md` explicitly warns against hardcoded checks for wrapper schema types; prefer structural properties on internals where applicable.
- Do not change published package versions.
- Do not run release or publish workflows.
- Use Nub (`nub@0.8.3`) for repository dependency management, scripts, and TypeScript execution.
- Tests must be TypeScript and use the repository's Vitest setup.
- For source changes, account for performance, memory, and bundle-size trade-offs.
- Keep public API and package export behaviour under test when relevant.

## 9. MVP boundaries

MVP:
1. inspect and pin a Zod checkout;
2. manually approve one candidate task;
3. write a task spec;
4. apply a reference patch in a worktree;
5. run feature/regression checks;
6. run a negative control;
7. export a package and evidence.

Later:
- AI-generated candidates and task drafts;
- multiple task difficulty tiers;
- mutation-test generation;
- benchmark dashboards;
- evaluation adapters for multiple coding agents.

The MVP should be reliable before it becomes autonomous.
