# Task: Registry Query Methods (`getById()`, `entries()`, and `find()`)

## Summary
Extend `$ZodRegistry` in `packages/zod/src/v4/core/registries.ts` with `getById(id)`, `entries()`, and `find(predicate)` so schemas registered in `z.registry()` or `z.globalRegistry` can be looked up by identifier, iterated in insertion order, and queried by metadata or schema predicate.

## Starting Repository
- Repository: `https://github.com/colinhacks/zod`
- Base commit: `b500a2ee95134f81d74da7911d7378dd2853d042` (`v4.6.7`)
- Target surface: `packages/zod/src/v4/core/registries.ts`

## Requirements
1. Add `getById(id: string): Schema | undefined` to `$ZodRegistry`:
   - Returns the currently registered schema associated with `id`, or `undefined` if absent or removed.
   - Ensure `add(schema, meta)` cleans up any previous `id` mapped to that `schema` in `_idmap` when `schema` is re-registered with a different `id` or without an `id`.
2. Add `entries(): [Schema, $replace<Meta, Schema> | undefined][]` to `$ZodRegistry`:
   - Returns all currently registered live schemas paired with their metadata resolved via `this.get(schema)` (so parent-inherited metadata is preserved).
   - Preserves insertion order of first registration; re-calling `add(schema, ...)` on an already-registered schema updates its metadata without duplicating its entry.
   - Uses `WeakRef` internally so unreferenced schemas can still be garbage collected.
3. Add `find(predicate: (meta: $replace<Meta, Schema> | undefined, schema: Schema) => boolean): Schema[]` to `$ZodRegistry`:
   - Iterates over live entries in insertion order and returns matching schemas.
4. Keep `clear()` and `remove(schema)` consistent across `_map`, `_idmap`, and live entry tracking.

## Acceptance Criteria
- `reg.getById("id")` returns the registered schema, updates cleanly when re-registered with a new `id`, and returns `undefined` after `remove()` or `clear()`.
- `reg.entries()` returns `[schema, resolvedMeta]` tuples in insertion order without duplicating re-registered schemas.
- `reg.find((meta, schema) => ...)` receives resolved metadata (including inherited metadata) and returns matching schemas in order.

## Edge Cases
- Schemas registered with no metadata (`reg.add(schema)`) appear in `entries()` with `undefined` metadata.
- Re-assigning the same `id` to a new schema or removing an unrelated schema must not corrupt `_idmap`.

## Non-goals
- Keep `_idmap` as `Map<string, Schema>` for backwards compatibility with existing registry consumers.
- Do not change the existing WeakMap-backed storage semantics for `has()` or `get()`.
- Do not modify `packages/zod/src/v3`.
