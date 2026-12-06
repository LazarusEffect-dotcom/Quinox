# Technical Explanation — Quinox (`zod-task-foundation`)

## 1. System Architecture & Pipeline Flow

**Quinox** (`quinox`) is an isolated TypeScript CLI factory built outside `colinhacks/zod` so that Zod's workspace manifests, lockfile (`pnpm-lock.yaml`), and published packages remain completely untouched. It exposes both individual pipeline stage commands and a unified `quinox run` orchestrator, supports both the 5 curated deep-subsystem tasks and a zero-cost live-repo **Dynamic Task Generator** (`src/dynamic/`), and includes CodeRabbit-style website connection hooks (`connect`, `status`, `disconnect`, `publish`) documented in `docs/WEBSITE_INTEGRATION.md`.

```text
  [Pinned Zod Git Checkout @ v4.6.7 (b500a2ee...)]
                        │
                        ▼
        1. Repository Inspector (inspect/*)
     verifies .git, HEAD SHA, cleanliness, nub@0.8.3,
     v3 / v4 core / classic / mini surfaces & tests
                        │
                        ▼
        2. Planner & Zero-Cost Dynamic Discovery
           (planning/* + dynamic/analyzer.ts)
     diffs classic vs. mini exports live for parity gaps,
     checks missing checks/formats, slices live anchors,
     & scores 6-dimension rubric (>= 10/12)
                        │
                        ▼
        3. Isolated Worktree Patcher & Synthesizer
           (reference/* + dynamic/synthesizer.ts)
     detached base/reference/mutation worktrees;
     captures git diff & checks patch hygiene
                        │
                        ▼
        4. Harbor 0.25.x Packager (harbor/generator.ts)
     emits task.toml, instruction.md, environment/Dockerfile,
     solution/{solve.sh,reference.patch},
     tests/{test.sh,fail_to_pass.json,pass_to_pass.json,*.test.ts}
                        │
                        ▼
        5. Docker + Harbor Validator (harbor/validator.ts, validation/*)
     harbor lint + nop (0.0) + oracle (1.0) + semantic mutation (< 1.0)
```

---

## 2. Key Design Decisions & Core Assumptions

### 2.1 Alignment to Official Innodata Harbor `0.25.x` Specification
- Early project draft specs (`docs/Design.md` and `docs/ANTIGRAVITY_PROMPT.md`) proposed an internal `metadata.json` + `task.md` schema as a placeholder before the official interface was supplied.
- Following the official Innodata AI Hackathon Track 1 guidelines and inspecting the installed `harbor==0.25.0` Python package (`TaskConfig`, `TaskPaths`, `OracleAgent`, `Verifier`, `lint/task.py`), the CLI directly emits valid **Harbor `0.25.x`** directories (`task.toml` with `version = "1.4"`, `instruction.md`, `environment/Dockerfile`, `solution/solve.sh`, `tests/test.sh`, `tests/fail_to_pass.json`, `tests/pass_to_pass.json`) that pass `harbor lint` and execute natively via `harbor run`.

### 2.2 Starting Commit Selection (`v4.6.7`) & Package Manager (`nub@0.8.3`)
- We selected official release tag **`v4.6.7`** (`b500a2ee95134f81d74da7911d7378dd2853d042`), which matches the supplied `zod-main/` snapshot (`packages/zod/package.json` version `4.6.7`, `.nvmrc` `24`).
- Although the hackathon PDF notes `pnpm install && pnpm build` generically for Zod, `zod@4.6.7` explicitly mandates **`nub@0.8.3`** in `package.json`, `AGENTS.md`, and `CONTRIBUTING.md`. Installing pinned `nub@0.8.3` inside the Linux Docker environment (`environment/Dockerfile`) reproduces Zod's native build and Vitest (including `compile-mode` and `tsc` typechecking) without altering upstream scripts or lockfiles.

### 2.3 Shared Digest-Pinned Docker Layer Caching
- Every generated task uses an identical `environment/Dockerfile` pinned by SHA-256 digest (`node:24.13.0-bookworm-slim@sha256:4660b1ca8b28d6d1906fd644abe34b2ed81d15434d26d845ef0aced307cf4b6f`) that installs `nub@0.8.3`, clones `colinhacks/zod`, checks out `b500a2ee95134f81d74da7911d7378dd2853d042`, and runs `nub install --frozen-lockfile && nub run build`.
- Digest pinning satisfies `harbor lint`'s `unpinned-image` check, and sharing identical layers across all 5 tasks makes subsequent Docker builds near-instant.

### 2.4 Reward Calculation & Typecheck Isolation in `tests/test.sh`
- `vitest.config.ts` in Zod runs both `packages/*` tests, `./vitest.compile.config.ts` (AOT `compile-mode`), and `tsc` typechecking (`**/*.test.ts`).
- Consequently, `tests/test.sh` runs `pass_to_pass.json` regression suites **before** copying the new feature test file into `/workspace`, preventing `tsc` type errors on missing new APIs from tainting baseline (`nop`) regression exit codes.
- It then copies the feature test file, runs `fail_to_pass.json`, and computes the exact PDF reward formula in Node.js:
  - `0.0` if any regression test fails or crashes;
  - `1.0` if all regression and feature tests pass;
  - `passed / total` (rounded to 4 decimals) for partial feature passes.

### 2.5 Cross-Platform Safety (Windows Host → Linux Containers)
- Shell scripts (`solve.sh`, `test.sh`) and unified diffs (`reference.patch`) are always written with strict LF (`\n`) endings via `writeLfFile()`.
- Git diff capture uses `runGitSyncRaw()` (without `.trimEnd()`) so blank unified-diff context lines (`" "`) are never stripped into corrupt patches.
- External process invocation uses `spawn(..., { shell: false })` with configurable timeouts and automatic Windows Registry `PATH` enrichment so `docker` and `harbor` resolve deterministically.

### 2.6 Semantic Mutation Testing (Negative Control)
- Rather than relying solely on `nop` (where the feature is absent), `quinox check --mutate` creates a disposable task copy, applies both `referenceEdits` and `mutationEdits` in an isolated worktree, verifies TypeScript builds cleanly (`noUnusedLocals` / `noUnusedParameters` respected), and runs `harbor run -a oracle`. Each mutation introduces a subtle semantic defect (not a syntax/import crash) and proves the test suite drops below `1.0`.

### 2.7 Zero-Cost Dynamic Task Generator (`src/dynamic/`)
- Beyond the 5 deep curated tasks, `src/dynamic/analyzer.ts` inspects the checked-out Zod codebase directly (zero paid LLM APIs, zero external runtime dependencies) to parse exported symbols across `core/api.ts`, `core/regexes.ts`, `classic/checks.ts`, `mini/checks.ts`, `classic/schemas.ts`, and `mini/schemas.ts`, diffing classic vs. mini re-exports (automatically catching genuine upstream parity gaps such as `_slugify` in `zod@4.6.7`) and slicing live verbatim edit anchors.
- `src/dynamic/synthesizer.ts` turns either auto-discovered opportunities (`quinox discover` / `--mode dynamic`) or declarative custom JSON files (`--spec <file>`) across 4 task families (`surface-parity`, `number-overwrite`, `string-format`, `string-overwrite`) into complete Harbor `0.25.x` packages with paired semantic mutations and isolated Vitest test suites, enforcing strict identifier and regex-flag allowlists to avoid code-injection risks.

---

## 3. Task Variation Strategy (5 Substantively Distinct Tasks)

To avoid superficial variations or simple rewording, the 5 tasks span **different Zod subsystems, architectural patterns, and API surfaces**:

1. **`zod-array-unique`** (`v4 core + classic + mini` — *Collection Check + JSON Schema*): Introduces a stateful `$ZodCheckUnique` check with structural canonical hashing, custom key selector `by`, structured issue `params`, and JSON Schema `uniqueItems` aggregation.
2. **`zod-registry-query`** (`v4 core` — *Metadata Registry & GC-Safe Indexing*): Extends `$ZodRegistry` with `WeakRef`-backed insertion-ordered iteration (`entries()`), predicate filtering (`find()`), inherited metadata lookup, and stale `_idmap` cleanup (`getById()`).
3. **`zod-error-path-filter`** (`v4 core + classic + mini` — *Recursive Error Traversal & Security Guards*): Adds `groupErrorByPath()` (recursing through `invalid_union`, `invalid_key`, and `invalid_element` issues with `__proto__`/`constructor` own-property guards) and immutable `filterError()`.
4. **`zod-string-collapse-whitespace`** (`v4 core + classic + mini` — *Value-Transforming Overwrite Check & AOT Compilation*): Adds `$ZodCheckOverwrite<string>` normalization composable with validation checks and `z.compile()`.
5. **`zod-object-rename`** (`v4 core + classic` — *Schema Structural Transformation & Type-Level Programming*): Adds `util.rename()` and `ZodObject.prototype.rename()` with compile-time `Rename<Shape, Mapping>` type remapping, lazy descriptor preservation, key-swap support, and construction-time collision/refinement validation.

---

## 4. Reused Components, Models, and Tools Declaration

In accordance with the Innodata AI Hackathon administrative rules, all reused components, tools, and AI models used in building and verifying this submission are declared below:

- **Target Open-Source Library:** `colinhacks/zod` (`v4.6.7`, MIT License)
- **Evaluation & Sandboxing Frameworks:** Harbor CLI (`harbor==0.25.0`), Docker Engine (`29.10.1`), `node:24.13.0-bookworm-slim`
- **Zod Toolchain inside Containers:** `nub@0.8.3`, Vitest (`vitest@4.1.5` including `compile-mode` and `tsc` typecheck), TypeScript (`~5.5.4`), `zshy`
- **Harness Toolchain:** Node.js `v24.21.0`, TypeScript `^5.8.0`, `node:test` (zero runtime npm dependencies)
- **AI Coding Agent & Models:** Google Antigravity IDE / Gemini models (used for architecture synthesis, blueprint authoring, CLI implementation, and verification orchestration)
- **Automated Code Review Tool:** CodeRabbit CLI (used for local static/security/quality review and remediation verification)
