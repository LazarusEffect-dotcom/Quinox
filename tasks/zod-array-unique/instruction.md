# Task: Array Uniqueness Validation (`z.unique()` and `ZodArray.prototype.unique()`)

## Summary
Add first-class array uniqueness validation to Zod v4 across `core`, `classic`, and `mini`. Consumers should be able to validate uniqueness with `.unique(params?)` on `ZodArray` or via the standalone check `z.unique(params?)` / `zm.unique(params?)`, with support for structural equality by default, an optional `by` key selector, and JSON Schema `uniqueItems` output.

## Starting Repository
- Repository: `https://github.com/colinhacks/zod`
- Base commit: `b500a2ee95134f81d74da7911d7378dd2853d042` (`v4.6.7`)
- Target surfaces: `packages/zod/src/v4/core`, `packages/zod/src/v4/classic`, `packages/zod/src/v4/mini`

## Requirements
1. Define `$ZodCheckUnique` (and `$ZodCheckUniqueDef`) in `packages/zod/src/v4/core/checks.ts` with `check: "unique"` and optional `by?: (item: T) => unknown`. Include `$ZodCheckUnique` in `$ZodChecks`.
2. Export `_unique` and `$ZodCheckUniqueParams` from `packages/zod/src/v4/core/api.ts` (re-exported via `core/index.ts`), and re-export `unique` in both `packages/zod/src/v4/classic/checks.ts` and `packages/zod/src/v4/mini/checks.ts`.
3. Add `.unique(params?: string | core.$ZodCheckUniqueParams<core.output<T>>): this` on `ZodArray<T>` in `packages/zod/src/v4/classic/schemas.ts`.
4. Uniqueness comparison rules:
   - When `by` is omitted, compare elements structurally (primitives including `NaN` treated as equal to `NaN`, `-0` equal to `0`, arrays element-by-element, plain objects independent of key insertion order, and `Date` by timestamp).
   - When `by` is provided, compute `by(item)` for each element and compare those keys structurally.
5. Issue reporting:
   - For each duplicate element at index `i` whose first matching occurrence was at `firstIndex`, push a `custom` issue with `path: [i]`, `input: items[i]`, `params: { firstIndex, duplicateIndex: i }`, and a clear message (respecting custom `error`/`message` params and `abort: true`).
   - Only run the check when `Array.isArray(payload.value)`.
6. JSON Schema emission:
   - In `packages/zod/src/v4/core/json-schema-processors.ts`, update `aggregateChecks` and `arrayProcessor` to emit `uniqueItems: true` when a `unique` check is attached without a custom `by` selector. Do NOT emit `uniqueItems` when `by` is present.

## Acceptance Criteria
- `z.array(z.number()).unique().parse([1, 2, 3])` succeeds; `[1, 2, 1, 3, 2]` fails with issues at paths `[2]` and `[4]` carrying `params.firstIndex` and `params.duplicateIndex`.
- Objects `[{ a: 1, b: 2 }, { b: 2, a: 1 }]` are detected as duplicates when `by` is omitted.
- `z.array(z.object({ id: z.number(), name: z.string() })).unique({ by: (u) => u.id, abort: true, error: "..." })` infers `u` cleanly, reports only the first duplicate when `abort: true`, and uses the custom error message.
- `zm.array(zm.string()).check(zm.unique("..."))` works in `zod/v4-mini`.
- `z.toJSONSchema(z.array(z.string()).unique())` includes `uniqueItems: true`, while a check with `by` omits `uniqueItems`.

## Edge Cases
- Empty arrays `[]` and single-element arrays pass.
- Cyclic object references do not crash with a stack overflow during comparison.
- `NaN` values are treated as duplicates of `NaN`.
- Non-array inputs do not cause `unique` to throw a runtime `TypeError`.

## Non-goals
- Do not modify `packages/zod/src/v3`.
- Do not change `package.json` versions or lockfiles.
