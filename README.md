# Quinox (`quinox`) — Automated Track 1 Coding Task Factory CLI (`colinhacks/zod`)

**Quinox** (`quinox`) is a globally installable, zero-runtime-dependency TypeScript **CLI tool** (with CodeRabbit-style website connection support) that inspects a pinned Git checkout of [`colinhacks/zod`](https://github.com/colinhacks/zod), verifies candidate feature opportunities against actual source/test trees, generates self-contained **Harbor `0.25.x`** task packages, validates them inside isolated Docker containers (`nop`, `oracle`, and semantic mutation/negative controls), and can publish validated tasks to a Quinox website backend.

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

## Build, Unit Test & Global Install

```bash
cd zod-task-foundation
npm install
npm run typecheck
npm run build
npm test
npm link   # installs `quinox` (and `zod-task` alias) globally on PATH
```

Once linked, verify from any directory:

```bash
quinox --version
quinox help
quinox status
```

---

## CLI Commands

### Task Factory Commands

| Command | Purpose |
|---|---|
| `quinox run --repo <path> [--mode <curated\|dynamic\|all>] [--limit <n>] [--spec <file>] [--out <dir>] [--check] [--mutate]` | Runs the full automated sequence end-to-end (`inspect` -> `plan` -> `generate` -> `validate-spec` -> optional `check --mutate`) and prints a summary. |
| `quinox inspect --repo <path> [--out <dir>] [--allow-dirty]` | Verifies `.git`, `git rev-parse HEAD`, cleanliness, manifests, `nub@0.8.3`, sanitizes origin URLs, and emits `repository.json` + `repository-map.json`. |
| `quinox discover --repo <path> [--out <dir>] [--limit <n>]` | Scans live Zod source files at zero cost to detect classic/mini parity gaps and synthesize new dynamic feature opportunities (`discovered-opportunities.json`). |
| `quinox plan --repo <path> [--out <dir>] [--include-dynamic] [--dynamic] [--limit <n>] [--allow-dirty]` | Verifies candidate features do not exist upstream, validates edit anchors, scores the 6-dimension rubric, and emits `candidates.json`. |
| `quinox generate --repo <path> (--task-id <id> \| --all \| --dynamic \| --spec <file>) [--limit <n>] [--out <dir>]` | Generates Harbor `0.25.x` task package(s) from curated blueprints, dynamic discovery, or a declarative `--spec` JSON file using isolated Git worktrees. |
| `quinox package --repo <path> --task-id <id> [--spec <file>] [--out <dir>]` | Alias for `generate --task-id <id>`. |
| `quinox validate-spec --task <task-dir>` | Checks required Harbor files, `[metadata].base_commit`, LF endings on `.sh`, zero solution/test leaks, JSON validity, and runs `harbor lint`. |
| `quinox prepare-worktrees --repo <path> --task <task-dir> [--worktrees-dir <dir>] [--cleanup]` | Creates or cleans up isolated detached `base`, `reference`, and `mutation` Git worktrees pinned to `task.toml`. |
| `quinox check --task <task-dir> [--repo <path>] [--out <dir>] [--mutate] [--spec <file>]` | Executes `harbor run` for `nop` (expects `0.0`), `oracle` (expects `1.0`), and optional semantic `mutation` (expects `< 1.0`), writing `validation/report.json`. |
| `quinox check-all --tasks-dir <dir> [--repo <path>] [--out <dir>] [--mutate]` | Runs `check` across every task under `--tasks-dir` and writes `validation-summary.json`. |

### Website Connection Commands

| Command | Purpose |
|---|---|
| `quinox connect --url <https://...> [--api-key-env <VAR>]` | Connects the CLI to a Quinox website endpoint (token remains in an env var, never saved on disk). |
| `quinox status` | Reports CLI version, connected website URL, and whether the token env var is set. |
| `quinox disconnect` | Removes saved website configuration (`~/.quinox/config.json`). |
| `quinox publish --task <task-dir> [--url <https://...>] [--dry-run] [--include-solution]` | Uploads a task package to `POST <endpoint>/api/v1/tasks` (omits `solution/reference.patch` unless `--include-solution` is set). |

See [`docs/WEBSITE_INTEGRATION.md`](docs/WEBSITE_INTEGRATION.md) for the full HTTP API contract.

---

## End-to-End Quickstart

### Abstract Single-Command Pipeline (`quinox run`)

```bash
# Run curated inspect -> plan -> generate -> validate-spec in one command
quinox run --repo ../zod-repo --mode curated --out runs/curated-pipeline

# Discover & synthesize new dynamic tasks live from source analysis, then verify in Docker (+ mutation)
quinox run --repo ../zod-repo --mode dynamic --limit 3 --out runs/dynamic-pipeline --check --mutate

# Generate a custom task from a declarative JSON spec without writing TypeScript code edits
quinox run --repo ../zod-repo --spec path/to/custom-spec.json --out runs/custom-pipeline --check --mutate
```

### Step-by-Step Commands

```bash
# 1. Inspect pinned Zod checkout (v4.6.7)
quinox inspect --repo ../zod-repo --out runs/inspect

# 2. Discover live dynamic opportunities ($0 source analyzer) & plan candidates
quinox discover --repo ../zod-repo --out runs/discover
quinox plan --repo ../zod-repo --include-dynamic --out runs/plan

# 3. Generate all 5 curated Harbor 0.25.x task packages (or --dynamic)
quinox generate --repo ../zod-repo --all --out tasks

# 4. Static + Harbor lint validation on a task
quinox validate-spec --task tasks/zod-array-unique

# 5. Full Docker validation matrix (nop + oracle + semantic mutation)
quinox check-all --tasks-dir tasks --repo ../zod-repo --out runs/harbor-validation --mutate

# 6. Preview website upload payload
quinox publish --task tasks/zod-array-unique --url https://api.quinox.dev --dry-run
```

---

## Clean Docker Reproducibility (For Judges)

To verify everything from a fresh machine with **Docker** and **Harbor `0.25.0`** (`pip install "harbor==0.25.*"`) without any local path assumptions:

```bash
# 1. Clone Quinox and the pinned Zod target repository side-by-side
git clone https://github.com/LazarusEffect-dotcom/Quinox.git
git clone --branch v4.6.7 --depth 1 https://github.com/colinhacks/zod.git zod-repo

# 2. Build and link Quinox CLI
cd Quinox
npm install && npm run build && npm test && npm link

# 3. Verify any generated task directly in Harbor Docker containers
harbor lint tasks/zod-array-unique
harbor run -p tasks/zod-array-unique -a nop -k 1 -o runs/nop -y      # expects reward: 0.0
harbor run -p tasks/zod-array-unique -a oracle -k 1 -o runs/oracle -y # expects reward: 1.0

# 4. Or run the full automated factory end-to-end against zod-repo
quinox run --repo ../zod-repo --mode curated --out runs/verify --check --mutate
```

---

## Generated Task Suite (`zod@4.6.7`, `b500a2ee95134f81d74da7911d7378dd2853d042`)

1. **`zod-array-unique`** (`v4 core + classic + mini`, `medium`) — `$ZodCheckUnique`, `z.unique()`, `ZodArray.prototype.unique()` with structural deep equality, `by` selector, structured issues, and JSON Schema `uniqueItems`.
2. **`zod-registry-query`** (`v4 core`, `medium`) — `getById()`, GC-safe insertion-ordered `entries()`, and `find()` on `$ZodRegistry` with weak `_idmap` cleanup and inherited metadata resolution.
3. **`zod-error-path-filter`** (`v4 core + classic + mini`, `medium`) — `groupErrorByPath()` and non-mutating `filterError()` with union/key/element recursion and prototype-key guards.
4. **`zod-string-collapse-whitespace`** (`v4 core + classic + mini`, `small`) — `_collapseWhitespace()` overwrite check and `ZodString.prototype.collapseWhitespace({ trim? })`, AOT-compilable via `z.compile()`.
5. **`zod-object-rename`** (`v4 core + classic`, `large`) — `util.rename()` and `ZodObject.prototype.rename(mapping)` with static `Rename<Shape, Mapping>` type mapping, key swaps, and collision checks.
