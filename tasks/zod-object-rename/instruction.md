# Task: Object Schema Key Renaming (`ZodObject.prototype.rename()`)

## Summary
Add a `.rename(mapping)` method to `ZodObject` (backed by `util.rename()` in `packages/zod/src/v4/core/util.ts`) that returns a new `ZodObject` with selected keys renamed while preserving each field's schema, optionality, defaults, and object configuration (`strip`, `strict`, `loose`, `catchall`), along with accurate TypeScript type inference.

## Starting Repository
- Repository: `https://github.com/colinhacks/zod`
- Base commit: `b500a2ee95134f81d74da7911d7378dd2853d042` (`v4.6.7`)
- Target surfaces: `packages/zod/src/v4/core/util.ts`, `packages/zod/src/v4/classic/schemas.ts`

## Requirements
1. In `packages/zod/src/v4/core/util.ts`, export type `Rename<Shape, Mapping>` and function `rename(schema, mapping)`:
   - Preserves `schema._zod.def` configuration (`catchall`, etc.) and lazy property descriptors on `shape`.
   - Throws an `Error` if `mapping` is not a plain object.
   - Throws an `Error` if `schema` has attached refinements (`checks`), matching `.pick()` and `.omit()`.
   - Throws an `Error` if any source key in `mapping` does not exist as an enumerable key in `schema`'s shape.
   - Throws an `Error` if any target key is not a non-empty string or is the reserved `"__proto__"` key.
   - Throws an `Error` if two source keys map to the same target key.
   - Throws an `Error` if a target key collides with an existing unrenamed key in the shape.
   - Allows swapping keys (e.g., `{ a: "b", b: "a" }`) because both `a` and `b` are being renamed.
   - Does not mutate the original `schema`.
2. In `packages/zod/src/v4/classic/schemas.ts`, add `rename` to `ZodObject`'s TypeScript interface and constructor methods:
   ```ts
   rename<const M extends Partial<Record<keyof Shape, string>>>(
     mapping: M & Record<Exclude<keyof M, keyof Shape>, never>
   ): ZodObject<util.Rename<Shape, M>, Config>;
   ```

## Acceptance Criteria
- `User.rename({ first_name: "firstName" })` updates both runtime parsing and `z.infer<typeof Renamed>` statically, preserving defaults/optionality.
- `z.strictObject({ a: z.string(), b: z.number() }).rename({ a: "b", b: "a" })` swaps types/schemas and keeps strict unknown-key rejection.
- `z.toJSONSchema(Renamed)` reflects the renamed property names and `required` keys.
- Invalid mappings (unknown source key, collision with unrenamed key, duplicate target key, empty target string, or refined object schema) throw descriptive `Error`s at construction time.

## Edge Cases
- Empty mapping `{}` returns an equivalent cloned `ZodObject`.
- Optional and defaulted fields keep their exact input/output optionality.

## Non-goals
- Do not modify `packages/zod/src/v3`.
- Do not strip or rename keys on nested child objects recursively.
