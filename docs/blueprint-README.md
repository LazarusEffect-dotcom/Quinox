# Zod AI Coding Task Foundation

A repository-specific blueprint for building a repeatable pipeline that creates, implements, tests, validates, and packages realistic feature-development tasks against the supplied Zod repository.

## Repository snapshot inspected

- Repository: `https://github.com/colinhacks/zod`
- Supplied archive: `zod-main.zip`
- Archive-reported revision marker: `9758cb66f47e82328f80ca59974dad0707f9ed48`
- Snapshot date shown in archive entries: 2026-12-02
- `packages/zod/package.json` version: `4.6.7`
- `.nvmrc`: `24`
- Root package manager: `nub@0.8.3`
- Workspaces: `packages/*`
- Tests: Vitest; tests are TypeScript
- Main implementation areas: `packages/zod/src/v4`, `packages/zod/src/v4/classic`, `packages/zod/src/v4/core`, `packages/zod/src/v4/mini`, `packages/zod/src/v3`

**Important revision caveat:** the supplied ZIP does not contain a `.git` directory. The 40-character value above appears as the ZIP archive comment and is recorded as the archive-reported revision marker, not independently verified as a Git commit. Before producing benchmark tasks, obtain a Git clone/worktree at the exact matching commit and confirm `git rev-parse HEAD`. If the marker cannot be verified, record the actual commit used and do not claim it matches the archive.

## Documents

- `Design.md` — architecture and pipeline.
- `Tasks.md` — implementation phases, acceptance criteria, and task authoring rules.
- `implementation.md` — module design, interfaces, and execution flow.
- `checker.md` — validation gates, commands, negative controls, and evidence.
- `ANTIGRAVITY_PROMPT.md` — paste-ready Google Antigravity implementation prompt.
- `templates/task-package.schema.json` — proposed machine-readable task metadata schema.
- `templates/task-template.md` — task authoring template.
- `prompts/task-authoring-prompt.md` — prompt for drafting a single task.

## Non-negotiable principles

1. Treat Zod as the target repository, not as the implementation language/framework for the task-generation harness.
2. Keep the harness outside Zod's published source packages. Do not add task-generator dependencies to Zod.
3. Pin the exact starting commit for every task.
4. Keep task instructions, reference patch, feature tests, regression tests, and validation evidence separate.
5. Prove tests detect missing or incorrect behaviour using a baseline/negative-control run, not only a passing reference run.
6. Never let an LLM be the sole judge of correctness.
7. Preserve Zod's contributor rules: use Nub, TypeScript tests, and respect the v3/v4 and classic/mini boundaries.
8. Do not modify version numbers, release workflows, publishing configuration, or unrelated packages.
9. Do not assume a task interface that was not supplied. The JSON schema here is a proposed internal format; adapt it to the official interface once provided.
