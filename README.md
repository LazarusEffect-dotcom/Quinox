# `zod-task-foundation` — Automated Track 1 Coding Task Factory CLI (`colinhacks/zod`)

`zod-task-foundation` is a standalone, zero-runtime-dependency TypeScript **CLI tool** (`zod-task`) that inspects a pinned Git checkout of [`colinhacks/zod`](https://github.com/colinhacks/zod), verifies candidate feature opportunities against actual source/test trees, generates self-contained **Harbor `0.25.x`** task packages, validates them inside isolated Docker containers (`nop`, `oracle`, and semantic mutation/negative controls), and enforces patch hygiene and line-ending invariants.

> **Target repository:** `https://github.com/colinhacks/zod`  
> **Pinned release tag / commit:** `v4.6.7` (`b500a2ee95134f81d74da7911d7378dd2853d042`)  
> **Task package standard:** Innodata AI Hackathon Track 1 — Harbor `0.25.x` (`harbor==0.25.0`)

---

## Prerequisites

- **Node.js** `>= 24.0.0` (verified with `v24.21.0`) and `npm`
- **Git** (`>= 2.40`)
- **Docker Engine / Docker Desktop** running (`docker ps` succeeds)
- **Harbor CLI `0.25.x`** (`pip install "harbor==0.25.*"`, verified with `0.25.0`)
- *(Optional for local code verification)* **CodeRabbit CLI** (`coderabbit auth status --agent`)

---

## Build & Unit Test the CLI

```bash
cd zod-task-foundation
npm install
npm run typecheck
npm run build
npm test
```

Running `npm run build` compiles TypeScript sources under `src/` to `dist/` with strict mode (`dist/cli.js` is the `zod-task` binary).

---

## CLI Commands

Run via `node dist/cli.js <command>` (or `npm run zod-task -- <command>`):

| Command | Purpose |
|---|---|
| `inspect --repo <path> [--out <dir>] [--allow-dirty]` | Verifies `.git`, `git rev-parse HEAD`, cleanliness, manifests, `nub@0.8.3`, and emits `repository.json` + `repository-map.json`. |
| `plan --repo <path> [--out <dir>] [--allow-dirty]` | Verifies candidate features do not exist upstream, validates edit anchors, scores the 6-dimension rubric, and emits `candidates.json`. |
| `generate --repo <path> (--task-id <id> \| --all) [--out <dir>]` | Generates Harbor `0.25.x` task package(s) using isolated Git worktrees, `git diff`, and patch hygiene checks. |
| `package --repo <path> --task-id <id> [--out <dir>]` | Alias for `generate --task-id <id>`. |
| `validate-spec --task <task-dir>` | Checks required Harbor files, 40-char `base_commit`, LF endings on `.sh`, zero solution/test leaks, JSON validity, and runs `harbor lint`. |
| `prepare-worktrees --repo <path> --task <task-dir> [--worktrees-dir <dir>] [--cleanup]` | Creates or cleans up isolated detached `base`, `reference`, and `mutation` Git worktrees. |
| `check --task <task-dir> [--repo <path>] [--out <dir>] [--mutate]` | Executes `harbor run` for `nop` (expects `0.0`), `oracle` (expects `1.0`), and optional semantic `mutation` (expects `< 1.0`), writing `validation/report.json`. |
| `check-all --tasks-dir <dir> [--repo <path>] [--out <dir>] [--mutate]` | Runs `check` across every task under `--tasks-dir` and writes `validation-summary.json`. |
| `help` | Prints CLI usage and flags. |

---

## End-to-End Quickstart

```bash
# 1. Inspect pinned Zod checkout (v4.6.7)
node dist/cli.js inspect --repo ../zod-repo --out runs/inspect

# 2. Plan & score all 5 candidate tasks
node dist/cli.js plan --repo ../zod-repo --out runs/plan

# 3. Generate all 5 Harbor 0.25.x task packages
node dist/cli.js generate --repo ../zod-repo --all --out tasks

# 4. Static + Harbor lint validation on a task
node dist/cli.js validate-spec --task tasks/zod-array-unique

# 5. Full Docker validation matrix (nop + oracle + semantic mutation)
node dist/cli.js check-all --tasks-dir tasks --repo ../zod-repo --out runs/harbor-validation --mutate
```

---

## Direct Harbor CLI Reproduction

Each generated folder under `tasks/<task-id>/` follows the official Harbor `0.25.x` layout:

```text
tasks/<task-id>/
├── task.toml
├── instruction.md
├── README.md
├── environment/
│   └── Dockerfile
├── solution/
│   ├── reference.patch
│   └── solve.sh
├── tests/
│   ├── <feature>.test.ts
│   ├── fail_to_pass.json
│   ├── pass_to_pass.json
│   └── test.sh
└── validation/
    └── report.json
```

You can also invoke Harbor directly on any task:

```bash
harbor run -p tasks/<task-id> -a nop -k 1 -o runs/manual/<task-id>-nop --no-delete -y
harbor run -p tasks/<task-id> -a oracle -k 1 -o runs/manual/<task-id>-oracle --no-delete -y
```

---

## Generated Task Suite (`zod@4.6.7`, `b500a2ee95134f81d74da7911d7378dd2853d042`)

1. **`zod-array-unique`** (`v4 core + classic + mini`, `medium`) — `$ZodCheckUnique`, `z.unique()`, `ZodArray.prototype.unique()` with structural deep equality, `by` selector, structured issues, and JSON Schema `uniqueItems`.
2. **`zod-registry-query`** (`v4 core`, `medium`) — `getById()`, GC-safe insertion-ordered `entries()`, and `find()` on `$ZodRegistry` with stale `_idmap` cleanup and inherited metadata resolution.
3. **`zod-error-path-filter`** (`v4 core + classic + mini`, `medium`) — `groupErrorByPath()` and non-mutating `filterError()` with union/key/element recursion and prototype-key guards.
4. **`zod-string-collapse-whitespace`** (`v4 core + classic + mini`, `small`) — `_collapseWhitespace()` overwrite check and `ZodString.prototype.collapseWhitespace({ trim? })`, AOT-compilable via `z.compile()`.
5. **`zod-object-rename`** (`v4 core + classic`, `large`) — `util.rename()` and `ZodObject.prototype.rename(mapping)` with static `Rename<Shape, Mapping>` type mapping, key swaps, and collision checks.
