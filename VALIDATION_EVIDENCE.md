# Validation Evidence — Quinox (`zod-task-foundation`)

All validation runs were executed inside isolated Linux Docker containers via **Harbor `0.25.0`** (`harbor run -p <task_dir> -a <nop|oracle> -k 1 -o <out_dir> --no-delete -y`) against pinned `colinhacks/zod` release tag **`v4.6.7`** (`b500a2ee95134f81d74da7911d7378dd2853d042`).

> **Note:** Each Vitest run in Zod executes across both the `zod` workspace project and the `compile-mode` project (`vitest.compile.config.ts`), plus TypeScript `tsc` typechecking (`vitest.config.ts`). Every `oracle` pass also executes `nub run build` (`zshy` CJS + ESM + `.d.ts`/`.d.cts` + Biome check) inside the container.

---

## 1. Harbor Validation Matrix (`5 / 5 Ready`)

| Task ID | Surface | `harbor lint` | `nop` Reward (Reg / Feat) | `oracle` Reward (Reg / Feat) | Mutation Reward (Reg / Feat) | Duration (`nop` / `oracle` / `mut`) | Status |
|---|---|---|---|---|---|---|---|
| `zod-array-unique` | `v4 core + classic + mini` | `0` (`[]`) | **`0.0`** (`588/588` / `0/12`) | **`1.0`** (`588/588` / `12/12`) | **`0.8333`** (`588/588` / `10/12`) | `41.2s` / `58.6s` / `58.8s` | `ready` |
| `zod-error-path-filter` | `v4 core + classic + mini` | `0` (`[]`) | **`0.0`** (`249/249` / `0/9`) | **`1.0`** (`249/249` / `9/9`) | **`0.5556`** (`249/249` / `5/9`) | `45.4s` / `61.0s` / `57.9s` | `ready` |
| `zod-object-rename` | `v4 core + classic` | `0` (`[]`) | **`0.0`** (`316/316` / `0/9`) | **`1.0`** (`316/316` / `9/9`) | **`0.7778`** (`316/316` / `7/9`) | `39.9s` / `57.4s` / `56.5s` | `ready` |
| `zod-registry-query` | `v4 core` | `0` (`[]`) | **`0.0`** (`60/60` / `0/9`) | **`1.0`** (`60/60` / `9/9`) | **`0.5556`** (`60/60` / `5/9`) | `39.3s` / `56.1s` / `58.7s` | `ready` |
| `zod-string-collapse-whitespace` | `v4 core + classic + mini` | `0` (`[]`) | **`0.0`** (`261/261` / `0/9`) | **`1.0`** (`261/261` / `9/9`) | **`0.3333`** (`261/261` / `3/9`) | `39.5s` / `57.2s` / `57.8s` | `ready` |

Per-task validation reports are stored in `tasks/<task-id>/validation/report.json`, and the aggregated summary is stored in `runs/harbor-validation/validation-summary.json`.

---

## 2. Semantic Mutation Controls Verified

Every mutation compiles cleanly under Zod's strict TypeScript config (`noUnusedLocals: true`, `noUnusedParameters: true`) and leaves existing regression tests passing, isolating test sensitivity to real behavioral defects:

1. **`zod-array-unique`** (`0.8333`, `10/12`): Coerces non-null objects with `String(keyVal)` instead of structural `_deepKey` comparison.
2. **`zod-error-path-filter`** (`0.5556`, `5/9`): Skips nested `invalid_union`/`invalid_key`/`invalid_element` recursion in `groupErrorByPath` and returns an empty error instead of `null` from `filterError`.
3. **`zod-object-rename`** (`0.7778`, `7/9`): Skips duplicate-target and unrenamed-key collision detection in `util.rename()`.
4. **`zod-registry-query`** (`0.5556`, `5/9`): Skips stale `id` cleanup on re-registration and returns raw `_map.get(schema)` instead of `this.get(schema)` (breaking metadata inheritance).
5. **`zod-string-collapse-whitespace`** (`0.3333`, `3/9`): Replaces only ASCII spaces (`/ +/g`) instead of Unicode whitespace (`/\s+/g`) and always trims even when `trim: false`.

---

## 3. CLI Unit Tests & Global Verification

- **`npm run typecheck` (`tsc --noEmit`):** Passed with `0` errors.
- **`npm run build` (`tsc`):** Compiled cleanly to `dist/`.
- **`npm test` (`node --test dist/**/*.test.js`):** **`11 / 11`** unit tests passed (CLI parser, help banner, LF writer & path traversal guard, patch hygiene, rubric scoring, Harbor templates, credential-safe URL validation, `[metadata]` TOML parsing, `validateHarborTaskSpec`, website connect/status/disconnect, and dry-run blind publish payload).
- **Global CLI (`npm link`):** Verified `quinox --version` (`1.0.0`) and `quinox status` from outside `zod-task-foundation/`.

---

## 4. Documented Failure Cases & Fixes Applied During Engineering

1. **Git Diff Blank-Line Truncation (`corrupt patch`):** `runGitSync` called `.trimEnd()` on `git diff` output, stripping trailing spaces on blank unified-diff context lines. Fixed by adding `runGitSyncRaw` for patch capture.
2. **Vitest Typecheck Cross-Contamination in `nop`:** Copying the new feature test into `/workspace` before running `pass_to_pass` tests caused Vitest's global `tsc` check to report `exitCode = 1` on `nop` even when all runtime regression tests passed. Fixed in `buildTestSh()` by running `pass_to_pass` suites before staging the feature test.
3. **Strict `noUnusedParameters` in Mutation Patches:** Zod's `.configs/tsconfig.base.json` enables `noUnusedLocals` and `noUnusedParameters`. Updated mutation edits so mutated functions still reference parameters/helpers and test semantic behavior rather than compile failures.
4. **Build Type Variance in `zod-array-unique` & `zod-object-rename`:** Fixed `$constructor<$ZodCheckUnique<any>>` variance and `util.Rename<Shape, M> extends infer R extends core.$ZodShape ? R : core.$ZodShape` so `zshy` CJS+ESM declaration builds succeed cleanly.
5. **ES2020 `lib` Target & `_idmap` Backwards Compatibility in `zod-registry-query`:** Replaced direct `WeakRef<Schema>` type syntax with a structural `WeakRef`-compatible interface (`globalThis.WeakRef` at runtime) and preserved `_idmap: Map<string, Schema>` because existing `registries.test.ts` asserts `reg._idmap.get(...) === schema` directly.
6. **CodeRabbit CLI Security & Quality Findings (`20` findings in Initial Review):** Fixed CWE-78 (`RUN ["git", "clone", ...]` exec-form + URL validation), CWE-522 (stripped URL credentials), strict `test.sh` pass-count/pending reward checks and staging guards, process-tree cleanup on command timeouts, guarded worktree cleanup, `error._zod.constr` reconstruction in `filterError`, and `aborted` guard on `$ZodCheckUnique`.
