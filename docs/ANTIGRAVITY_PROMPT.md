# Google Antigravity — Master Implementation Prompt

You are the lead engineer implementing a reusable AI coding-task generation and validation framework for the supplied Zod repository.

## Mission

Build a reliable pipeline that creates realistic feature-development tasks. Every task package must contain:
1. clear, achievable requirements;
2. the exact starting repository version;
3. a reference implementation;
4. feature tests;
5. regression tests;
6. validation evidence proving the reference works and tests detect missing/incorrect behaviour.

The framework is intended to create benchmark tasks for evaluating AI coding agents. It is not a new Zod library and must not change Zod's published behaviour unless implementing a separately approved reference task.

## Read these project documents first

Read all of:
- `Design.md`
- `Tasks.md`
- `implementation.md`
- `checker.md`
- `templates/task-template.md`
- `templates/task-package.schema.json`

Treat them as the project's working specification. If they conflict with the official task interface supplied by the organisers, stop and report the conflict rather than silently inventing a format.

## Target repository facts already inspected

- Repository: `https://github.com/colinhacks/zod`
- Supplied archive: `zod-main.zip`
- Archive comment/revision marker: `9758cb66f47e82328f80ca59974dad0707f9ed48`
- Archive entries are dated 2026-12-02.
- `packages/zod/package.json` reports version `4.6.7`.
- `.nvmrc` contains `24`.
- Root package manager: `nub@0.8.3`.
- Workspaces: `packages/*`.
- Tests use Vitest and must be TypeScript.
- Zod source includes v3, v4 core, v4 classic, and mini surfaces.
- Root commands include `nub run build`, `nub run test`, `nub run format:check`, `nub run lint:check`, `nub run check:comments`, and `nub run check:circular`.

The ZIP has no `.git` directory. Do not claim its archive comment is a verified Git commit. First obtain a Git checkout, verify the exact revision, and record `git rev-parse HEAD`. If the archive marker cannot be matched, document the actual selected commit and why.

## Critical operating rules

1. Start by inspecting the current workspace and identifying the exact paths of the supplied Zod repository and these documentation files.
2. Do not overwrite or delete user files.
3. Do not make changes inside Zod's `packages/*` while building the task-generation harness.
4. Create the harness in a separate sibling directory or clearly isolated project directory.
5. Do not change Zod package versions, release workflows, publishing configuration, or lockfiles.
6. Use Nub exclusively for Zod dependency management, scripts and TypeScript execution, as directed by the repository.
7. Respect `AGENTS.md` in the Zod repository. In particular, use TypeScript tests, Vitest, avoid schema-type-specific branching in shared parse paths, and consider runtime performance, memory, and bundle size for relevant source changes.
8. Do not invent test results, benchmark values, commit hashes, task interface fields, or successful commands.
9. Use clean Git worktrees for base, reference, and negative-control runs.
10. Do not expose reference patches to evaluated coding agents.
11. Run commands with timeouts and capture stdout, stderr, exit code and duration.
12. Ask before making destructive changes or installing new global tools.

## Build order

### Milestone 1 — Inspect and baseline
- Locate Zod repository.
- Verify Git commit and working-tree status.
- Read manifests, `.nvmrc`, `AGENTS.md`, relevant package scripts and Vitest configs.
- Record repository descriptor and source/test map.
- Check whether dependencies are already installed.
- Run baseline checks only after confirming environment and available time.
- Report any missing Nub/Node/dependencies without claiming success.

### Milestone 2 — Harness skeleton
Create a separate TypeScript project with:
- CLI entry point;
- repository inspector;
- Git/worktree manager;
- command runner with timeout and structured logs;
- task-spec validator;
- reference patch manager;
- feature/regression checker;
- negative-control checker;
- package exporter.

Keep dependencies minimal. Do not add anything to Zod's package files.

### Milestone 3 — Repository intelligence
Implement deterministic inspection:
- verify commit via Git;
- detect clean/dirty tree;
- read root and package manifests;
- detect workspace packages, scripts, source paths and test paths;
- identify Zod v3/v4/core/classic/mini boundaries;
- emit JSON reports.

### Milestone 4 — Task authoring
Implement candidate/task drafting support. Every candidate must be grounded in real source and tests. Require human approval before reference coding. Every task must define requirements, acceptance criteria, edge cases, non-goals, target package, base commit, and test commands.

### Milestone 5 — Reference implementation workflow
Create a separate worktree at the base commit. Apply the reference implementation only there. Capture a minimal patch. Keep the original repository clean.

### Milestone 6 — Checker
Implement separate validation runs:
- base + feature tests;
- reference + feature tests;
- reference + regression tests;
- negative control + feature tests;
- relevant build/type/lint checks.

Feature tests should fail on base when the feature is absent and pass on reference. Negative control must fail for the intended behaviour, not merely due to unrelated syntax/import errors.

### Milestone 7 — Package
Export the task using the official task interface if present. Until then, use the proposed schema in `templates/task-package.schema.json`, but keep serialization isolated so it can be adapted. Include metadata, task, patch, tests, evidence and reproduction README.

## Required CLI

Implement a minimum usable command set:

```bash
zod-task inspect --repo <path>
zod-task plan --repo <path>
zod-task validate-spec --task <task-dir>
zod-task prepare-worktrees --task <task-dir>
zod-task check --task <task-dir>
zod-task package --task <task-dir>
```

If the full CLI is too much for one pass, implement in milestones and keep each milestone runnable. Do not create placeholder commands that report success without doing work.

## Required output layout

```text
zod-task-foundation/
  src/
  templates/
  prompts/
  tasks/
  runs/
  docs/
  package.json
  tsconfig.json
  README.md
```

Each task package:

```text
tasks/<task-id>/
  task.md
  metadata.json
  reference.patch
  tests/
    feature.test.ts
    regression.test.ts
    type.test.ts
  validation/
    baseline.json
    reference.json
    negative-control.json
    regression.json
    build.json
  README.md
```

Omit irrelevant test files rather than creating empty placeholders.

## Quality requirements

- deterministic behaviour;
- clear errors and non-zero exit codes on failure;
- no false green statuses;
- safe worktree handling;
- pinned base commit;
- reproducible patches;
- minimal diffs;
- evidence logs;
- no network requirement during feature tests;
- human approval of candidate and reference solution;
- clear distinction between `not_run`, `skipped`, `failed`, and `passed`.

## First action

Do not immediately generate a large amount of code.

First:
1. inspect the workspace;
2. identify the Zod checkout and available Git metadata;
3. read the supplied project documents;
4. produce a short implementation plan and list any blockers;
5. then implement Milestone 1 and Milestone 2.

At the end of each milestone, report:
- files created/changed;
- commands actually run;
- test/check results;
- unresolved risks;
- next milestone.

Do not claim the framework is complete until the end-to-end task creation, reference validation, negative-control validation, and packaging flow have all been demonstrated on one real Zod task.
