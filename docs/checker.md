# Checker — Validation and Evidence Protocol

## 1. Purpose

The checker establishes that:
1. the reference implementation satisfies the task;
2. feature tests detect missing or incorrect feature behaviour;
3. existing functionality remains intact;
4. the result can be reproduced from the recorded starting revision.

A green reference run alone is insufficient.

## 2. Required validation states

| State | Code under test | Expected result |
|---|---|---|
| Baseline | Original base commit + feature tests | Feature tests fail because feature is absent |
| Reference | Base commit + reference patch + feature tests | Feature tests pass |
| Regression | Reference patch + relevant existing tests | Existing tests pass |
| Negative control | Deliberately broken reference feature + feature tests | At least one relevant feature test fails |
| Build/type | Reference patch | Required build/type checks pass |

If a task is a bug-fix task where the base already contains the feature but has incorrect behaviour, adapt the baseline expectation to the specific failing regression case.

## 3. Repository commands

Run from the Zod repository root. The supplied revision's guidance specifies Nub 0.8.3 and Node 24+.

Install:
```bash
nub install --frozen-lockfile
```

Build:
```bash
nub run build
```

Full test suite:
```bash
nub run test
```

Targeted Vitest:
```bash
nub exec --node vitest run <path-to-test>
```

Formatting and lint:
```bash
nub run format:check
nub run lint:check
nub run check:comments
```

Circular dependency check:
```bash
nub run check:circular
```

Do not run every expensive check after every small edit. During development, run targeted tests; before packaging, run all required checks for the affected scope and record what was not run.

## 4. Test coverage checklist

### Behaviour
- normal valid input;
- invalid input;
- boundary values;
- missing/undefined/null values where relevant;
- error shape/message where part of the contract;
- sync and async parsing where relevant;
- transformations/refinements/defaults where relevant.

### Type behaviour
- inferred output type;
- inferred input type where relevant;
- optionality/nullability;
- generic inference;
- compile-time regression when public TypeScript types change.

### API surface
- correct public import path;
- classic API where relevant;
- mini API where relevant;
- core API where relevant;
- v3 compatibility only if task scope requires it;
- package export/build resolution where relevant.

### Regression
- nearest existing tests;
- affected package suite;
- integration/resolution tests when package exports or declarations change;
- unrelated suites only when justified by risk.

## 5. Negative-control strategy

Use at least one of these, preferably two:

### A. Base-revision control
Run the new feature tests against the unmodified base revision. The tests should fail because the feature is missing.

### B. Mutated-reference control
Create a disposable copy of the reference worktree and deliberately break or remove the new behaviour. Run feature tests. At least one relevant test must fail.

Do not mutate the canonical reference worktree. Do not commit the mutation. Preserve the exact mutation description and resulting failing test.

A mutation that causes an unrelated import/build failure is weak evidence. The failing assertion should demonstrate the missing behaviour.

## 6. Evidence format

Each command record should include:
- command array;
- working directory (relative path preferred);
- base commit and patch identifier;
- start timestamp;
- duration;
- exit code;
- status;
- stdout/stderr artifact paths;
- environment summary (Node, Nub, OS);
- whether command was skipped and why.

Example:
```json
{
  "name": "targeted-feature-tests",
  "command": ["nub", "exec", "--node", "vitest", "run", "packages/zod/src/v4/classic/tests/example.test.ts"],
  "status": "passed",
  "exitCode": 0,
  "durationMs": 1420,
  "stdout": "validation/logs/feature.stdout.txt",
  "stderr": "validation/logs/feature.stderr.txt"
}
```

This is an illustrative evidence record, not a claim that the command has been executed.

## 7. Final gate

Mark a task `ready` only if:
- [ ] base commit is verified;
- [ ] base working tree is clean;
- [ ] task spec passes validation;
- [ ] reference patch applies cleanly;
- [ ] reference feature tests pass;
- [ ] base or negative control demonstrates test sensitivity;
- [ ] relevant regression tests pass;
- [ ] required build/type checks pass;
- [ ] evidence files exist and match actual command runs;
- [ ] task package schema validates;
- [ ] fresh-checkout reproduction succeeds or limitations are explicitly recorded.

Possible statuses:
- `draft`
- `blocked`
- `validation_failed`
- `ready`
- `retired`

Never mark a skipped or unexecuted check as passed.
