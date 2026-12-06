# Tasks — Implementation Roadmap

## Phase 0 — Lock down the target snapshot

### T0.1 Obtain and verify a Git checkout
- Clone or fetch `https://github.com/colinhacks/zod`.
- Identify the exact commit represented by the supplied archive.
- Compare relevant files against the archive.
- Record `git rev-parse HEAD`.
- If exact matching cannot be established, choose a commit deliberately and document the deviation.

Acceptance:
- A clean checkout exists.
- The verified commit SHA is recorded.
- Zod package version is recorded.
- No task is authored against an unpinned branch name.

### T0.2 Establish a clean baseline
Use the repository's own setup guidance:
```bash
nub install --frozen-lockfile
nub run build
nub run test
nub run format:check
nub run lint:check
nub run check:comments
nub run check:circular
```
Run the full baseline where the environment allows. Capture exit codes, tool versions, timestamps, and logs. If a command cannot run, report why; do not mark it as passed.

Acceptance:
- Baseline report exists.
- Failures are classified as pre-existing/environmental/task-related.
- The working tree is clean after baseline.

## Phase 1 — Build the harness skeleton

### T1.1 Create an isolated TypeScript harness
- Create `zod-task-foundation/` beside the Zod checkout, not inside `packages/zod`.
- Add TypeScript project configuration and a minimal CLI.
- Do not add dependencies to Zod.
- Keep the harness dependency list minimal.

Acceptance:
- `inspect`, `validate`, and `package` commands are represented in the CLI interface.
- Harness runs independently of Zod's own build.
- No Zod source or lockfile changes.

### T1.2 Repository inspector
- Read root and package manifests.
- Detect Node version, package manager, workspace list, scripts, package version, source roots, test roots.
- Verify Git HEAD and working-tree cleanliness.
- Emit `repository.json` and `repository-map.json`.

Acceptance:
- Output is deterministic for the same checkout.
- Missing Git metadata is a hard error for benchmark packaging.
- Do not infer a commit from archive comments.

### T1.3 Command runner
- Execute commands without shell-string interpolation where possible.
- Capture stdout, stderr, exit code, duration, command, cwd and environment summary.
- Apply configurable timeouts.
- Never silently swallow failures.

Acceptance:
- Every run produces machine-readable evidence.
- Non-zero exit codes remain failures.

## Phase 2 — Task planning and specification

### T2.1 Candidate generator
- Use source/test maps to propose scoped feature opportunities.
- Every candidate cites the relevant source and test paths.
- Identify affected package surfaces (v4 core/classic/mini, v3, docs, integration, resolution).
- Add complexity and risk notes.
- Require human approval before reference implementation.

Acceptance:
- No unsupported candidate is accepted automatically.
- Candidate includes an observable behaviour and likely test location.

### T2.2 Task spec validator
- Validate required sections: summary, context, requirements, acceptance criteria, edge cases, non-goals, environment, base commit.
- Ensure each criterion is objectively testable.
- Reject ambiguous terms such as "better", "robust", or "user-friendly" unless operationally defined.

Acceptance:
- Invalid task specs fail validation with actionable messages.
- Valid task specs serialize to the package schema.

### T2.3 Task authoring prompt
- Build a prompt that grounds task ideas in repository files and tests.
- Require citations as file paths and symbol names (not invented line numbers).
- Require the model to state uncertainty and avoid assuming maintainers would accept a feature.

Acceptance:
- A human can review and approve a task before implementation.

## Phase 3 — Reference implementation

### T3.1 Worktree manager
- Create a detached worktree at the exact base SHA.
- Create a separate reference worktree/branch for the implementation.
- Keep candidate/agent worktrees separate from reference worktree.

Acceptance:
- Base checkout remains unchanged.
- Reference patch is reproducible from base SHA.
- Cleanup does not delete user data or unrelated worktrees.

### T3.2 Reference patch capture
- Capture only intended source, tests and documentation changes.
- Reject package version changes, release workflow changes, lockfile churn, and unrelated formatting unless explicitly approved.
- Save patch and changed-file manifest.

Acceptance:
- Patch applies cleanly to the base SHA.
- Patch contains no unrelated modifications.

### T3.3 Reference quality review
- Check implementation against every requirement.
- Check API exports and package variants affected.
- Check performance/memory/bundle implications for relevant source changes.
- Require human approval for final reference.

Acceptance:
- Requirement-to-code traceability exists.
- No requirement is marked complete without implementation evidence.

## Phase 4 — Tests and checker

### T4.1 Feature tests
- Write TypeScript Vitest tests in the appropriate existing test directory.
- Cover happy path, invalid input, boundary conditions and error semantics.
- Include compile/type inference tests when public type behaviour changes.

Acceptance:
- Each acceptance criterion maps to one or more tests.
- Tests are deterministic and do not require network access.

### T4.2 Regression tests
- Identify nearby existing behaviour and public entry points.
- Run targeted existing tests and relevant package suites.
- Include classic/mini/core/v3 checks only where affected.

Acceptance:
- Existing relevant tests pass on the reference implementation.
- The scope of regression coverage is documented.

### T4.3 Negative-control validation
- Run feature tests on the unmodified base: they should fail for the missing feature.
- Run feature tests on the reference patch: they should pass.
- Create a controlled broken variant (e.g. revert the new branch/logic or use a known incorrect implementation) and ensure at least one test fails.
- Do not edit the official reference patch to manufacture a pass.

Acceptance:
- Evidence proves tests distinguish base from reference.
- At least one meaningful negative control is recorded.
- If the feature tests already pass on base, investigate whether the feature exists already or tests are weak.

### T4.4 Build, type and lint checks
Relevant commands:
```bash
nub run build
nub run test
nub run format:check
nub run lint:check
nub run check:comments
nub run check:circular
```
Targeted test example from repository guidance:
```bash
nub exec --node vitest run packages/zod/src/v4/classic/tests/string.test.ts
```
Use the actual affected test path; the example is not a universal target.

Acceptance:
- Required checks are recorded with status and logs.
- Do not claim full validation if only targeted tests ran.

## Phase 5 — Packaging

### T5.1 Package task
Include:
- `task.md`
- `metadata.json`
- `reference.patch`
- feature/regression/type tests
- baseline/reference/negative-control/regression evidence
- README with reproduction instructions

Acceptance:
- Package validates against the selected interface schema.
- Base SHA and repository URL are present.
- Every referenced file exists.
- No secrets or local absolute paths are included.

### T5.2 Reproducibility test
- Create a fresh checkout at the recorded SHA.
- Apply the patch.
- Run the documented commands.
- Verify the evidence can be regenerated.

Acceptance:
- A second clean environment can reproduce the result, or limitations are explicitly documented.

## Phase 6 — Benchmark handoff

- Provide the task package to each coding system without the reference patch.
- Keep the reference patch private during evaluation.
- Apply each agent's output to a clean base worktree.
- Run the same feature, regression, build and type checks.
- Score using deterministic test results; use human review for code quality and maintainability.

Do not expose reference solution files or test-only hints to the coding agent if the benchmark protocol expects blind evaluation.

## Definition of Done

A task is complete only when:
- base revision is pinned and verifiable;
- task spec is clear and achievable;
- reference patch applies cleanly;
- reference passes feature and relevant regression tests;
- base and negative control fail the intended feature tests;
- required build/type/lint checks are recorded;
- package is schema-valid and reproducible;
- validation evidence is complete and honest.
