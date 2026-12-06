# Task: String Whitespace Collapsing (`collapseWhitespace()`)

## Summary
Add a `collapseWhitespace` overwrite check and `ZodString` method to Zod v4 (`core`, `classic`, and `mini`). It normalizes consecutive whitespace runs (`\s+`) into single ASCII spaces and trims leading/trailing whitespace by default.

## Starting Repository
- Repository: `https://github.com/colinhacks/zod`
- Base commit: `b500a2ee95134f81d74da7911d7378dd2853d042` (`v4.6.7`)
- Target surfaces: `packages/zod/src/v4/core`, `packages/zod/src/v4/classic`, `packages/zod/src/v4/mini`

## Requirements
1. In `packages/zod/src/v4/core/api.ts`, define `$ZodCollapseWhitespaceOptions` (`{ trim?: boolean | undefined }`) and `_collapseWhitespace(options?: $ZodCollapseWhitespaceOptions): checks.$ZodCheckOverwrite<string>` using `_overwrite`.
2. Re-export `collapseWhitespace` from `packages/zod/src/v4/classic/checks.ts` and `packages/zod/src/v4/mini/checks.ts`.
3. Add `.collapseWhitespace(options?: core.$ZodCollapseWhitespaceOptions): this` to `_ZodString` in `packages/zod/src/v4/classic/schemas.ts`.
4. Normalization semantics:
   - Replace every run of one or more whitespace characters (`/\s+/g`) with a single ASCII space `" "`.
   - When `options?.trim` is `true` or `undefined` (default), trim leading and trailing whitespace.
   - When `options?.trim` is `false`, do not trim, so leading/trailing whitespace runs collapse to a single `" "`.
5. Ensure compatibility with chained string checks (`.min()`, `.max()`, `.toLowerCase()`) and `z.compile()`.

## Acceptance Criteria
- `z.string().collapseWhitespace().parse("  hello\t\n  world  ")` returns `"hello world"`.
- `z.string().collapseWhitespace({ trim: false }).parse("   hello   world   ")` returns `" hello world "`.
- Whitespace-only input `"   \t\n   "` returns `""` with default `trim: true` and `" "` with `trim: false`.
- `zm.string().check(zm.collapseWhitespace())` works in `zod/v4-mini`.
- `z.compile(z.string().collapseWhitespace())` produces identical output.

## Edge Cases
- Empty string `""` returns `""` regardless of `trim`.
- Non-ASCII Unicode whitespace (such as non-breaking space `\u00a0`) is collapsed to `" "`.

## Non-goals
- Do not modify `packages/zod/src/v3`.
- Do not change existing `trim()` or `slugify()` behavior.
