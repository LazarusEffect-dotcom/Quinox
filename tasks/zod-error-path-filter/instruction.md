# Task: Error Grouping & Filtering Utilities (`groupErrorByPath()` and `filterError()`)

## Summary
Add `groupErrorByPath` and `filterError` to `packages/zod/src/v4/core/errors.ts` and re-export them from `v4/core`, `v4/classic`, and `v4/mini`. These utilities allow callers to index error messages/mapped issues by dot-path strings and derive filtered `ZodError` instances without mutating the original error.

## Starting Repository
- Repository: `https://github.com/colinhacks/zod`
- Base commit: `b500a2ee95134f81d74da7911d7378dd2853d042` (`v4.6.7`)
- Target surfaces: `packages/zod/src/v4/core`, `packages/zod/src/v4/classic`, `packages/zod/src/v4/mini`

## Requirements
1. Implement `groupErrorByPath` in `packages/zod/src/v4/core/errors.ts`:
   - Signature overloads matching `formatError` / `treeifyError`:
     - `groupErrorByPath<T>(error: $ZodError<T>): Record<string, string[]>`
     - `groupErrorByPath<T, U>(error: $ZodError<T>, mapper?: (issue: $ZodIssue) => U): Record<string, U[]>`
   - Recursively unpack nested `invalid_union` (when `issue.errors.length > 0`), `invalid_key`, and `invalid_element` issues by prepending `issue.path`, matching `treeifyError`/`formatError`.
   - Group each leaf issue under `toDotPath(fullPath)` (producing `""` for root-level issues).
   - Guard against prototype-property collisions (`__proto__`, `constructor`, `toString`) by creating own properties rather than mutating `Object.prototype`.
2. Implement `filterError` in `packages/zod/src/v4/core/errors.ts`:
   - Signature: `filterError<T>(error: $ZodError<T>, predicate: (issue: $ZodIssue) => boolean): $ZodError<T> | null`
   - Returns `null` if no issues match `predicate`.
   - Otherwise returns a new error instance containing only matching issues, preserving the input error's class/prototype (e.g. `ZodError`) and `name` without mutating the original `error`.
3. Re-export `groupErrorByPath` and `filterError` from `packages/zod/src/v4/classic/external.ts` and `packages/zod/src/v4/mini/external.ts` (and `core/index.ts` via `export * from "./errors.js"`).

## Acceptance Criteria
- `z.groupErrorByPath(err)` groups root (`""`), nested object (`"user.name"`), array (`"tags[0]"`), and union branch errors accurately.
- `zm.groupErrorByPath(err, (iss) => iss.code)` infers `Record<string, $ZodIssueCode[]>`.
- Keys named `__proto__`, `constructor`, and `toString` are recorded as own enumerable properties on the returned object.
- `z.filterError(err, pred)` returns a `ZodError` when >= 1 issue matches, `null` when 0 match, and leaves `err.issues` untouched.

## Edge Cases
- Empty union `errors: []` (e.g., multiple-match `xor`) falls through as a leaf issue rather than dropping silently.
- Special characters in path keys use `toDotPath` quoting rules.

## Non-goals
- Do not modify `packages/zod/src/v3`.
- Do not change existing behavior of `flattenError`, `formatError`, `treeifyError`, or `prettifyError`.
