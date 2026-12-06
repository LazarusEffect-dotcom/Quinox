import { scoreRubric } from "../planning/rubric.js";
import type { TaskBlueprint } from "../types.js";

export const ZOD_BASE_COMMIT = "b500a2ee95134f81d74da7911d7378dd2853d042";

export const ZOD_TASK_BLUEPRINTS: TaskBlueprint[] = [
  {
    id: "zod-array-unique",
    packageName: "innodata-zod/zod-array-unique",
    title: "Add array uniqueness validation check and ZodArray .unique() method",
    description:
      "Add first-class uniqueness validation ($ZodCheckUnique / z.unique() / ZodArray.unique()) with optional key selector, structured duplicate issues, and JSON Schema uniqueItems emission.",
    difficulty: "medium",
    targetSurface: "v4 core + classic + mini",
    keywords: ["zod", "typescript", "array", "unique", "validation"],
    sourcePaths: [
      "packages/zod/src/v4/core/checks.ts",
      "packages/zod/src/v4/core/api.ts",
      "packages/zod/src/v4/core/json-schema-processors.ts",
      "packages/zod/src/v4/classic/checks.ts",
      "packages/zod/src/v4/classic/schemas.ts",
      "packages/zod/src/v4/mini/checks.ts",
    ],
    relatedTestPaths: [
      "packages/zod/src/v4/classic/tests/array.test.ts",
      "packages/zod/src/v4/classic/tests/to-json-schema.test.ts",
      "packages/zod/src/v4/mini/tests/checks.test.ts",
    ],
    publicSurface: [
      "core.$ZodCheckUnique",
      "core._unique",
      "classic z.unique",
      "classic ZodArray.prototype.unique",
      "mini z.unique",
    ],
    behaviourToAdd:
      "Validate that array elements are unique using structural deep equality by default or a custom `by(item)` selector, emit structured custom issues pointing at duplicate indices, and emit `uniqueItems: true` in JSON Schema when no custom selector is used.",
    compatibilityRisks: [
      "Must guard `when` with `Array.isArray(payload.value)` so non-array inputs do not trigger uniqueness errors alongside invalid_type.",
      "Compile mode must gracefully fall back to the runtime parser for arrays with `.unique()` without breaking existing compiled schemas.",
      "Deep equality must handle primitives (including NaN and -0/+0), plain objects regardless of key order, nested arrays, and Date instances.",
    ],
    absentSymbolsToVerify: ["$ZodCheckUnique", "_unique("],
    featureTestRepoPath: "packages/zod/src/v4/classic/tests/array-unique.test.ts",
    failToPassTests: ["packages/zod/src/v4/classic/tests/array-unique.test.ts"],
    passToPassTests: [
      "packages/zod/src/v4/classic/tests/array.test.ts",
      "packages/zod/src/v4/classic/tests/to-json-schema.test.ts",
      "packages/zod/src/v4/mini/tests/checks.test.ts",
    ],
    rubric: scoreRubric({
      clarity: 2,
      scope: 2,
      testability: 2,
      repositoryFit: 2,
      regressionRisk: 2,
      reproducibility: 2,
      notes: "Touches core checks/api/json-schema plus classic and mini surfaces with deterministic tests.",
    }),
    referenceEdits: [
      {
        filePath: "packages/zod/src/v4/core/checks.ts",
        mode: "insertAfter",
        anchor: `/** Default \`when\` for length-based checks: run only on non-nullish values with a \`length\`. */
const _whenHasLength = (payload: schemas.ParsePayload): boolean => {
  const val = payload.value;
  return !util.nullish(val) && (val as any).length !== undefined;
};`,
        content: `

function _deepKey(value: unknown, seen: Set<object>): string {
  if (value === null) return "null";
  if (value === undefined) return "undefined";
  const t = typeof value;
  if (t === "string") return \`s:\${(value as string).length}:\${value}\`;
  if (t === "number") return Number.isNaN(value) ? "n:NaN" : \`n:\${Object.is(value, -0) ? 0 : value}\`;
  if (t === "boolean") return value ? "b:1" : "b:0";
  if (t === "bigint") return \`bi:\${value}\`;
  if (t === "symbol") return \`sym:\${String(value)}\`;
  if (value instanceof Date) return \`date:\${Number.isNaN(value.getTime()) ? "NaN" : value.getTime()}\`;
  if (typeof value !== "object") return \`other:\${String(value)}\`;
  if (seen.has(value as object)) return "cycle";
  seen.add(value as object);
  try {
    if (Array.isArray(value)) {
      return \`[\${value.map((item) => _deepKey(item, seen)).join(",")}]\`;
    }
    const keys = Object.keys(value as Record<string, unknown>).sort();
    return \`{\${keys.map((k) => \`\${k.length}:\${k}=\${_deepKey((value as Record<string, unknown>)[k], seen)}\`).join(",")}}\`;
  } finally {
    seen.delete(value as object);
  }
}

////////////////////////////////////
/////     $ZodCheckUnique      /////
////////////////////////////////////
export interface $ZodCheckUniqueDef<T = unknown> extends $ZodCheckDef {
  check: "unique";
  by?: ((item: T) => unknown) | undefined;
}

export interface $ZodCheckUniqueInternals<T = unknown> extends $ZodCheckInternals<readonly T[]> {
  def: $ZodCheckUniqueDef<T>;
  issc: errors.$ZodIssueCustom;
}

export interface $ZodCheckUnique<T = unknown> extends $ZodCheck<readonly T[]> {
  _zod: $ZodCheckUniqueInternals<T>;
}

export const $ZodCheckUnique: core.$constructor<$ZodCheckUnique<any>> = /*@__PURE__*/ core.$constructor(
  "$ZodCheckUnique",
  (inst, def) => {
    $ZodCheck.init(inst, def);
    inst._zod.def.when ??= (payload) => Array.isArray(payload.value) && !util.aborted(payload);

    inst._zod.check = (payload) => {
      const items = payload.value;
      const seen = new Map<string, number>();
      for (let i = 0; i < items.length; i++) {
        const keyVal = def.by ? def.by(items[i]) : items[i];
        const key = _deepKey(keyVal, new Set());
        const firstIndex = seen.get(key);
        if (firstIndex !== undefined) {
          payload.issues.push({
            code: "custom",
            path: [i],
            input: items[i],
            params: { firstIndex, duplicateIndex: i },
            ...(!def.error
              ? { message: \`Duplicate array element at index \${i} (first seen at index \${firstIndex})\` }
              : {}),
            inst,
            continue: !def.abort,
          });
          if (def.abort) return;
        } else {
          seen.set(key, i);
        }
      }
    };
  }
);`,
      },
      {
        filePath: "packages/zod/src/v4/core/checks.ts",
        mode: "replace",
        anchor: `  | $ZodCheckMimeType
  | $ZodCheckOverwrite;`,
        content: `  | $ZodCheckMimeType
  | $ZodCheckOverwrite
  | $ZodCheckUnique;`,
      },
      {
        filePath: "packages/zod/src/v4/core/api.ts",
        mode: "insertAfter",
        anchor: `export function _length(
  length: number,
  params?: string | $ZodCheckLengthEqualsParams
): checks.$ZodCheckLengthEquals<util.HasLength> {
  return new checks.$ZodCheckLengthEquals({
    check: "length_equals",
    ...util.normalizeParams(params),
    length,
  });
}`,
        content: `

export type $ZodCheckUniqueParams<T = unknown> = CheckParams<checks.$ZodCheckUnique<T>, "when">;
// @__NO_SIDE_EFFECTS__
export function _unique<T = unknown>(
  params?: string | $ZodCheckUniqueParams<T>
): checks.$ZodCheckUnique<T> {
  return new checks.$ZodCheckUnique({
    check: "unique",
    ...util.normalizeParams(params),
  } as any) as checks.$ZodCheckUnique<T>;
}`,
      },
      {
        filePath: "packages/zod/src/v4/core/json-schema-processors.ts",
        mode: "replace",
        anchor: `  // a datetime that drops the offset or the seconds accepts what \`date-time\` forbids, so the keyword is withheld
  laxFormat?: boolean;
}`,
        content: `  // a datetime that drops the offset or the seconds accepts what \`date-time\` forbids, so the keyword is withheld
  laxFormat?: boolean;
  uniqueItems?: boolean;
}`,
      },
      {
        filePath: "packages/zod/src/v4/core/json-schema-processors.ts",
        mode: "replace",
        anchor: `  mime_type: (agg, def) => intersectMime(agg, def.mime),
};`,
        content: `  mime_type: (agg, def) => intersectMime(agg, def.mime),
  unique: (agg, def) => {
    if (!def.by) agg.uniqueItems = true;
  },
};`,
      },
      {
        filePath: "packages/zod/src/v4/core/json-schema-processors.ts",
        mode: "replace",
        anchor: `  const def = schema._zod.def as schemas.$ZodArrayDef;
  const { minimum, maximum } = aggregateChecks(schema);
  if (typeof minimum === "number") json.minItems = minimum;
  if (typeof maximum === "number") json.maxItems = maximum;`,
        content: `  const def = schema._zod.def as schemas.$ZodArrayDef;
  const { minimum, maximum, uniqueItems } = aggregateChecks(schema);
  if (typeof minimum === "number") json.minItems = minimum;
  if (typeof maximum === "number") json.maxItems = maximum;
  if (uniqueItems) json.uniqueItems = true;`,
      },
      {
        filePath: "packages/zod/src/v4/classic/checks.ts",
        mode: "replace",
        anchor: `  _slugify as slugify,
  type $RefinementCtx as RefinementCtx,`,
        content: `  _slugify as slugify,
  _unique as unique,
  type $RefinementCtx as RefinementCtx,`,
      },
      {
        filePath: "packages/zod/src/v4/mini/checks.ts",
        mode: "replace",
        anchor: `  _toUpperCase as toUpperCase,
} from "../core/index.js";`,
        content: `  _toUpperCase as toUpperCase,
  _unique as unique,
} from "../core/index.js";`,
      },
      {
        filePath: "packages/zod/src/v4/classic/schemas.ts",
        mode: "replace",
        anchor: `  length(len: number, params?: string | core.$ZodCheckLengthEqualsParams): this;

  unwrap(): T;`,
        content: `  length(len: number, params?: string | core.$ZodCheckLengthEqualsParams): this;
  unique(params?: string | core.$ZodCheckUniqueParams<core.output<T>>): this;

  unwrap(): T;`,
      },
      {
        filePath: "packages/zod/src/v4/classic/schemas.ts",
        mode: "replace",
        anchor: `    length(n, params) {
      return this.check(checks.length(n, params));
    },
    unwrap() {`,
        content: `    length(n, params) {
      return this.check(checks.length(n, params));
    },
    unique(params) {
      return this.check(checks.unique(params as any));
    },
    unwrap() {`,
      },
    ],
    mutationDescription:
      "Deliberately coerce non-null objects with String(keyVal) instead of structural _deepKey comparison.",
    mutationEdits: [
      {
        filePath: "packages/zod/src/v4/core/checks.ts",
        mode: "replace",
        anchor: `      for (let i = 0; i < items.length; i++) {
        const keyVal = def.by ? def.by(items[i]) : items[i];
        const key = _deepKey(keyVal, new Set());`,
        content: `      for (let i = 0; i < items.length; i++) {
        const keyVal = def.by ? def.by(items[i]) : items[i];
        const key = typeof keyVal === "object" && keyVal !== null ? String(keyVal) : _deepKey(keyVal, new Set());`,
      },
    ],
    featureTestContent: `import { expect, expectTypeOf, test } from "vitest";
import * as z from "zod/v4";
import * as zm from "zod/v4-mini";

test("classic array.unique() validates primitives and objects", () => {
  const schema = z.array(z.number()).unique();
  expect(schema.parse([1, 2, 3])).toEqual([1, 2, 3]);
  expect(schema.parse([])).toEqual([]);
  const res = schema.safeParse([1, 2, 1, 3, 2]);
  expect(res.success).toBe(false);
  if (!res.success) {
    expect(res.error.issues).toHaveLength(2);
    expect(res.error.issues[0]?.code).toBe("custom");
    expect(res.error.issues[0]?.path).toEqual([2]);
    expect((res.error.issues[0] as any)?.params).toEqual({ firstIndex: 0, duplicateIndex: 2 });
    expect(res.error.issues[1]?.path).toEqual([4]);
  }
});

test("structural deep equality ignores object key order and handles NaN", () => {
  const objArr = z.array(z.object({ a: z.number(), b: z.number() })).unique();
  expect(objArr.parse([{ a: 1, b: 2 }, { a: 1, b: 3 }])).toEqual([
    { a: 1, b: 2 },
    { a: 1, b: 3 },
  ]);
  const dupObj = objArr.safeParse([
    { a: 1, b: 2 },
    { b: 2, a: 1 },
  ]);
  expect(dupObj.success).toBe(false);
  if (!dupObj.success) {
    expect(dupObj.error.issues[0]?.path).toEqual([1]);
  }

  const anyArr = z.array(z.any()).unique();
  expect(anyArr.safeParse([Number.NaN, Number.NaN]).success).toBe(false);
});

test("custom key selector \`by\` and abort/error options", () => {
  const userArr = z
    .array(z.object({ id: z.number(), name: z.string() }))
    .unique({ by: (u) => u.id, abort: true, error: "Duplicate user id" });

  expectTypeOf(userArr).toEqualTypeOf<z.ZodArray<z.ZodObject<{ id: z.ZodNumber; name: z.ZodString }>>>();
  expect(userArr.parse([{ id: 1, name: "A" }, { id: 2, name: "A" }])).toHaveLength(2);

  const dup = userArr.safeParse([
    { id: 1, name: "A" },
    { id: 1, name: "B" },
    { id: 1, name: "C" },
  ]);
  expect(dup.success).toBe(false);
  if (!dup.success) {
    expect(dup.error.issues).toHaveLength(1);
    expect(dup.error.issues[0]?.message).toBe("Duplicate user id");
    expect(dup.error.issues[0]?.path).toEqual([1]);
  }
});

test("mini z.unique() and JSON Schema emission", () => {
  const miniArr = zm.array(zm.string()).check(zm.unique("must be unique"));
  expect(miniArr.parse(["a", "b"])).toEqual(["a", "b"]);
  const bad = miniArr.safeParse(["a", "a"]);
  expect(bad.success).toBe(false);
  if (!bad.success) {
    expect(bad.error.issues[0]?.message).toBe("must be unique");
    expect(bad.error.issues[0]?.path).toEqual([1]);
  }

  const jsonSchema = z.toJSONSchema(z.array(z.string()).unique());
  expect(jsonSchema.uniqueItems).toBe(true);

  const customSelectorSchema = z.toJSONSchema(
    z.array(z.object({ id: z.number() })).unique({ by: (x) => x.id })
  );
  expect(customSelectorSchema.uniqueItems).toBeUndefined();
});
`,
    instructionMarkdown: `# Task: Array Uniqueness Validation (\`z.unique()\` and \`ZodArray.prototype.unique()\`)

## Summary
Add first-class array uniqueness validation to Zod v4 across \`core\`, \`classic\`, and \`mini\`. Consumers should be able to validate uniqueness with \`.unique(params?)\` on \`ZodArray\` or via the standalone check \`z.unique(params?)\` / \`zm.unique(params?)\`, with support for structural equality by default, an optional \`by\` key selector, and JSON Schema \`uniqueItems\` output.

## Starting Repository
- Repository: \`https://github.com/colinhacks/zod\`
- Base commit: \`${ZOD_BASE_COMMIT}\` (\`v4.6.7\`)
- Target surfaces: \`packages/zod/src/v4/core\`, \`packages/zod/src/v4/classic\`, \`packages/zod/src/v4/mini\`

## Requirements
1. Define \`$ZodCheckUnique\` (and \`$ZodCheckUniqueDef\`) in \`packages/zod/src/v4/core/checks.ts\` with \`check: "unique"\` and optional \`by?: (item: T) => unknown\`. Include \`$ZodCheckUnique\` in \`$ZodChecks\`.
2. Export \`_unique\` and \`$ZodCheckUniqueParams\` from \`packages/zod/src/v4/core/api.ts\` (re-exported via \`core/index.ts\`), and re-export \`unique\` in both \`packages/zod/src/v4/classic/checks.ts\` and \`packages/zod/src/v4/mini/checks.ts\`.
3. Add \`.unique(params?: string | core.$ZodCheckUniqueParams<core.output<T>>): this\` on \`ZodArray<T>\` in \`packages/zod/src/v4/classic/schemas.ts\`.
4. Uniqueness comparison rules:
   - When \`by\` is omitted, compare elements structurally (primitives including \`NaN\` treated as equal to \`NaN\`, \`-0\` equal to \`0\`, arrays element-by-element, plain objects independent of key insertion order, and \`Date\` by timestamp).
   - When \`by\` is provided, compute \`by(item)\` for each element and compare those keys structurally.
5. Issue reporting:
   - For each duplicate element at index \`i\` whose first matching occurrence was at \`firstIndex\`, push a \`custom\` issue with \`path: [i]\`, \`input: items[i]\`, \`params: { firstIndex, duplicateIndex: i }\`, and a clear message (respecting custom \`error\`/\`message\` params and \`abort: true\`).
   - Only run the check when \`Array.isArray(payload.value)\`.
6. JSON Schema emission:
   - In \`packages/zod/src/v4/core/json-schema-processors.ts\`, update \`aggregateChecks\` and \`arrayProcessor\` to emit \`uniqueItems: true\` when a \`unique\` check is attached without a custom \`by\` selector. Do NOT emit \`uniqueItems\` when \`by\` is present.

## Acceptance Criteria
- \`z.array(z.number()).unique().parse([1, 2, 3])\` succeeds; \`[1, 2, 1, 3, 2]\` fails with issues at paths \`[2]\` and \`[4]\` carrying \`params.firstIndex\` and \`params.duplicateIndex\`.
- Objects \`[{ a: 1, b: 2 }, { b: 2, a: 1 }]\` are detected as duplicates when \`by\` is omitted.
- \`z.array(z.object({ id: z.number(), name: z.string() })).unique({ by: (u) => u.id, abort: true, error: "..." })\` infers \`u\` cleanly, reports only the first duplicate when \`abort: true\`, and uses the custom error message.
- \`zm.array(zm.string()).check(zm.unique("..."))\` works in \`zod/v4-mini\`.
- \`z.toJSONSchema(z.array(z.string()).unique())\` includes \`uniqueItems: true\`, while a check with \`by\` omits \`uniqueItems\`.

## Edge Cases
- Empty arrays \`[]\` and single-element arrays pass.
- Cyclic object references do not crash with a stack overflow during comparison.
- \`NaN\` values are treated as duplicates of \`NaN\`.
- Non-array inputs do not cause \`unique\` to throw a runtime \`TypeError\`.

## Non-goals
- Do not modify \`packages/zod/src/v3\`.
- Do not change \`package.json\` versions or lockfiles.
`,
  },
  {
    id: "zod-registry-query",
    packageName: "innodata-zod/zod-registry-query",
    title: "Add getById(), entries(), and find() query APIs to $ZodRegistry",
    description:
      "Extend $ZodRegistry in v4/core/registries.ts with getById(id), entries(), and find(predicate), keeping _idmap synchronized on updates/removals and supporting GC-safe iteration.",
    difficulty: "medium",
    targetSurface: "v4 core",
    keywords: ["zod", "typescript", "registry", "metadata", "query"],
    sourcePaths: ["packages/zod/src/v4/core/registries.ts"],
    relatedTestPaths: ["packages/zod/src/v4/classic/tests/registries.test.ts"],
    publicSurface: [
      "$ZodRegistry.prototype.getById",
      "$ZodRegistry.prototype.entries",
      "$ZodRegistry.prototype.find",
    ],
    behaviourToAdd:
      "Allow querying schemas in any $ZodRegistry (including globalRegistry) by id via getById(), listing live [schema, meta] pairs in insertion order via entries(), and filtering via find(predicate).",
    compatibilityRisks: [
      "Strong references in an internal list would leak garbage-collected schemas; must use WeakRef and prune collected entries.",
      "Re-registering a schema with a new id or removing it must delete any stale entry in _idmap.",
      "Entries must preserve original insertion order and evaluate inherited parent metadata via get(schema).",
    ],
    absentSymbolsToVerify: ["getById(", "entries():", "find("],
    featureTestRepoPath: "packages/zod/src/v4/classic/tests/registry-query.test.ts",
    failToPassTests: ["packages/zod/src/v4/classic/tests/registry-query.test.ts"],
    passToPassTests: ["packages/zod/src/v4/classic/tests/registries.test.ts"],
    rubric: scoreRubric({
      clarity: 2,
      scope: 2,
      testability: 2,
      repositoryFit: 2,
      regressionRisk: 2,
      reproducibility: 2,
      notes: "Self-contained enhancement to $ZodRegistry with GC-safe WeakRef tracking.",
    }),
    referenceEdits: [
      {
        filePath: "packages/zod/src/v4/core/registries.ts",
        mode: "replace",
        anchor: `  _map: WeakMap<Schema, $replace<Meta, Schema>> = new WeakMap();
  _idmap: Map<string, Schema> = new Map();

  add<S extends Schema>(
    schema: S,
    ..._meta: undefined extends Meta ? [$replace<Meta, S>?] : [$replace<Meta, S>]
  ): this {
    const meta: any = _meta[0];
    this._map.set(schema, meta!);
    if (meta && typeof meta === "object" && "id" in meta) {
      this._idmap.set(meta.id!, schema);
    }
    return this as any;
  }

  clear(): this {
    this._map = new WeakMap();
    this._idmap = new Map();
    return this;
  }

  remove(schema: Schema): this {
    const meta: any = this._map.get(schema);
    if (meta && typeof meta === "object" && "id" in meta) {
      this._idmap.delete(meta.id!);
    }
    this._map.delete(schema);
    return this;
  }`,
        content: `  _map: WeakMap<Schema, $replace<Meta, Schema>> = new WeakMap();
  _idmap: Map<string, Schema> = new Map();
  _refs: { deref(): Schema | undefined }[] = [];

  add<S extends Schema>(
    schema: S,
    ..._meta: undefined extends Meta ? [$replace<Meta, S>?] : [$replace<Meta, S>]
  ): this {
    const alreadyRegistered = this._map.has(schema);
    const WR = (globalThis as any).WeakRef as (new <T extends object>(target: T) => { deref(): T | undefined }) | undefined;
    if (!alreadyRegistered && !WR) {
      throw new Error("WeakRef is required for $ZodRegistry iteration without retaining schemas.");
    }
    const prevMeta: any = this._map.get(schema);
    if (prevMeta && typeof prevMeta === "object" && typeof prevMeta.id === "string") {
      if (this._idmap.get(prevMeta.id) === schema) {
        this._idmap.delete(prevMeta.id);
      }
    }
    const meta: any = _meta[0];
    this._map.set(schema, meta!);
    if (!alreadyRegistered && WR) {
      this._refs.push(new WR(schema));
    }
    if (meta && typeof meta === "object" && typeof meta.id === "string") {
      this._idmap.set(meta.id, schema);
    }
    return this as any;
  }

  clear(): this {
    this._map = new WeakMap();
    this._idmap = new Map();
    this._refs = [];
    return this;
  }

  remove(schema: Schema): this {
    const meta: any = this._map.get(schema);
    if (meta && typeof meta === "object" && typeof meta.id === "string") {
      if (this._idmap.get(meta.id) === schema) {
        this._idmap.delete(meta.id);
      }
    }
    this._map.delete(schema);
    this._refs = this._refs.filter((ref) => {
      const target = ref.deref();
      return target !== undefined && target !== schema;
    });
    return this;
  }

  getById(id: string): Schema | undefined {
    const schema = this._idmap.get(id);
    if (!schema || !this._map.has(schema)) return undefined;
    return schema;
  }

  entries(): [Schema, $replace<Meta, Schema> | undefined][] {
    const result: [Schema, $replace<Meta, Schema> | undefined][] = [];
    const alive: { deref(): Schema | undefined }[] = [];
    for (const ref of this._refs) {
      const schema = ref.deref();
      if (!schema || !this._map.has(schema)) continue;
      alive.push(ref);
      result.push([schema, this.get(schema)]);
    }
    this._refs = alive;
    return result;
  }

  find(predicate: (meta: $replace<Meta, Schema> | undefined, schema: Schema) => boolean): Schema[] {
    const matches: Schema[] = [];
    for (const [schema, meta] of this.entries()) {
      if (predicate(meta, schema)) matches.push(schema);
    }
    return matches;
  }`,
      },
    ],
    mutationDescription:
      "Deliberately fail to clean up previous id entries on re-registration and skip inherited metadata in find()/entries() by returning raw _map values instead of this.get(schema).",
    mutationEdits: [
      {
        filePath: "packages/zod/src/v4/core/registries.ts",
        mode: "replace",
        anchor: `    const prevMeta: any = this._map.get(schema);
    if (prevMeta && typeof prevMeta === "object" && typeof prevMeta.id === "string") {
      if (this._idmap.get(prevMeta.id) === schema) {
        this._idmap.delete(prevMeta.id);
      }
    }`,
        content: `    // broken mutation: skip stale id cleanup`,
      },
      {
        filePath: "packages/zod/src/v4/core/registries.ts",
        mode: "replace",
        anchor: `      result.push([schema, this.get(schema)]);`,
        content: `      result.push([schema, this._map.get(schema)]);`,
      },
    ],
    featureTestContent: `import { expect, expectTypeOf, test } from "vitest";
import * as z from "zod/v4";

test("registry getById retrieves registered schemas and cleans up stale ids", () => {
  const reg = z.registry<{ id?: string; tag?: string }>();
  const s1 = z.string();
  const s2 = z.number();

  reg.add(s1, { id: "user_email", tag: "pii" });
  reg.add(s2, { id: "user_age", tag: "metric" });

  expect(reg.getById("user_email")).toBe(s1);
  expect(reg.getById("user_age")).toBe(s2);
  expect(reg.getById("missing")).toBeUndefined();

  // Re-registering s1 with a new id must remove the old id mapping
  reg.add(s1, { id: "email_v2", tag: "pii" });
  expect(reg.getById("user_email")).toBeUndefined();
  expect(reg.getById("email_v2")).toBe(s1);

  reg.remove(s2);
  expect(reg.getById("user_age")).toBeUndefined();

  reg.clear();
  expect(reg.getById("email_v2")).toBeUndefined();
});

test("registry entries() preserves insertion order and reflects inherited metadata", () => {
  const reg = z.registry<{ id?: string; description?: string; deprecated?: boolean } | undefined>();
  const base = z.string().register(reg, { id: "base", description: "base desc" });
  const child = base.clone();
  reg.add(child, { deprecated: true });
  const third = z.boolean();
  reg.add(third);

  const allEntries = reg.entries();
  expectTypeOf(allEntries).toEqualTypeOf<
    [z.core.$ZodType, { id?: string; description?: string; deprecated?: boolean } | undefined][]
  >();
  expect(allEntries.map(([s]) => s)).toEqual([base, child, third]);
  expect(allEntries[1]?.[1]).toEqual({ description: "base desc", deprecated: true });
  expect(allEntries[2]?.[1]).toBeUndefined();
});

test("registry find() filters schemas using resolved metadata and schema", () => {
  const reg = z.registry<{ role: "admin" | "user"; deprecated?: boolean }>();
  const a = z.string().register(reg, { role: "admin", deprecated: true });
  const b = z.number().register(reg, { role: "user" });
  const c = z.boolean().register(reg, { role: "admin" });

  // Re-adding b should not duplicate it in entries/find
  reg.add(b, { role: "admin" });

  const admins = reg.find((meta) => meta?.role === "admin");
  expect(admins).toEqual([a, b, c]);

  const activeAdmins = reg.find((meta, schema) => meta?.role === "admin" && !meta.deprecated && schema !== c);
  expect(activeAdmins).toEqual([b]);

  reg.remove(b);
  expect(reg.find((meta) => meta?.role === "admin")).toEqual([a, c]);
});
`,
    instructionMarkdown: `# Task: Registry Query Methods (\`getById()\`, \`entries()\`, and \`find()\`)

## Summary
Extend \`$ZodRegistry\` in \`packages/zod/src/v4/core/registries.ts\` with \`getById(id)\`, \`entries()\`, and \`find(predicate)\` so schemas registered in \`z.registry()\` or \`z.globalRegistry\` can be looked up by identifier, iterated in insertion order, and queried by metadata or schema predicate.

## Starting Repository
- Repository: \`https://github.com/colinhacks/zod\`
- Base commit: \`${ZOD_BASE_COMMIT}\` (\`v4.6.7\`)
- Target surface: \`packages/zod/src/v4/core/registries.ts\`

## Requirements
1. Add \`getById(id: string): Schema | undefined\` to \`$ZodRegistry\`:
   - Returns the currently registered schema associated with \`id\`, or \`undefined\` if absent or removed.
   - Ensure \`add(schema, meta)\` cleans up any previous \`id\` mapped to that \`schema\` in \`_idmap\` when \`schema\` is re-registered with a different \`id\` or without an \`id\`.
2. Add \`entries(): [Schema, $replace<Meta, Schema> | undefined][]\` to \`$ZodRegistry\`:
   - Returns all currently registered live schemas paired with their metadata resolved via \`this.get(schema)\` (so parent-inherited metadata is preserved).
   - Preserves insertion order of first registration; re-calling \`add(schema, ...)\` on an already-registered schema updates its metadata without duplicating its entry.
   - Uses \`WeakRef\` internally so unreferenced schemas can still be garbage collected.
3. Add \`find(predicate: (meta: $replace<Meta, Schema> | undefined, schema: Schema) => boolean): Schema[]\` to \`$ZodRegistry\`:
   - Iterates over live entries in insertion order and returns matching schemas.
4. Keep \`clear()\` and \`remove(schema)\` consistent across \`_map\`, \`_idmap\`, and live entry tracking.

## Acceptance Criteria
- \`reg.getById("id")\` returns the registered schema, updates cleanly when re-registered with a new \`id\`, and returns \`undefined\` after \`remove()\` or \`clear()\`.
- \`reg.entries()\` returns \`[schema, resolvedMeta]\` tuples in insertion order without duplicating re-registered schemas.
- \`reg.find((meta, schema) => ...)\` receives resolved metadata (including inherited metadata) and returns matching schemas in order.

## Edge Cases
- Schemas registered with no metadata (\`reg.add(schema)\`) appear in \`entries()\` with \`undefined\` metadata.
- Re-assigning the same \`id\` to a new schema or removing an unrelated schema must not corrupt \`_idmap\`.

## Non-goals
- Keep \`_idmap\` as \`Map<string, Schema>\` for backwards compatibility with existing registry consumers.
- Do not change the existing WeakMap-backed storage semantics for \`has()\` or \`get()\`.
- Do not modify \`packages/zod/src/v3\`.
`,
  },
  {
    id: "zod-error-path-filter",
    packageName: "innodata-zod/zod-error-path-filter",
    title: "Add groupErrorByPath() and filterError() error inspection utilities",
    description:
      "Add groupErrorByPath and filterError utilities in v4/core/errors.ts (re-exported via core, classic, and mini) with nested union/key/element traversal and prototype-pollution guards.",
    difficulty: "medium",
    targetSurface: "v4 core + classic + mini",
    keywords: ["zod", "typescript", "error", "path", "filter"],
    sourcePaths: [
      "packages/zod/src/v4/core/errors.ts",
      "packages/zod/src/v4/classic/external.ts",
      "packages/zod/src/v4/mini/external.ts",
    ],
    relatedTestPaths: [
      "packages/zod/src/v4/classic/tests/error-utils.test.ts",
      "packages/zod/src/v4/classic/tests/error.test.ts",
      "packages/zod/src/v4/mini/tests/error.test.ts",
    ],
    publicSurface: [
      "core.groupErrorByPath",
      "core.filterError",
      "classic z.groupErrorByPath",
      "classic z.filterError",
      "mini z.groupErrorByPath",
      "mini z.filterError",
    ],
    behaviourToAdd:
      "Group flattened leaf error messages/objects by dot-path string via groupErrorByPath(), and produce a non-mutated filtered ZodError (or null) via filterError().",
    compatibilityRisks: [
      "Path segments like `__proto__`, `constructor`, or `toString` must be safely written as own properties using Object.defineProperty / hasOwnProperty checks (matching treeifyError/formatError).",
      "filterError must not mutate the input error or its issues array and must preserve the error constructor/name (`ZodError` vs `$ZodError`).",
    ],
    absentSymbolsToVerify: ["groupErrorByPath", "filterError"],
    featureTestRepoPath: "packages/zod/src/v4/classic/tests/error-path-filter.test.ts",
    failToPassTests: ["packages/zod/src/v4/classic/tests/error-path-filter.test.ts"],
    passToPassTests: [
      "packages/zod/src/v4/classic/tests/error-utils.test.ts",
      "packages/zod/src/v4/classic/tests/error.test.ts",
      "packages/zod/src/v4/mini/tests/error.test.ts",
    ],
    rubric: scoreRubric({
      clarity: 2,
      scope: 2,
      testability: 2,
      repositoryFit: 2,
      regressionRisk: 2,
      reproducibility: 2,
      notes: "Follows existing treeifyError/formatError conventions in v4/core/errors.ts.",
    }),
    referenceEdits: [
      {
        filePath: "packages/zod/src/v4/core/errors.ts",
        mode: "insertAfter",
        anchor: `  // Convert Map to formatted string
  return lines.join("\\n");
}`,
        content: `

export function groupErrorByPath<T>(error: $ZodError<T>): Record<string, string[]>;
export function groupErrorByPath<T, U>(error: $ZodError<T>, mapper?: (issue: $ZodIssue) => U): Record<string, U[]>;
export function groupErrorByPath<T, U>(error: $ZodError<T>, mapper = (issue: $ZodIssue) => issue.message as U) {
  const grouped: Record<string, U[]> = {};
  const processError = (err: { issues: $ZodIssue[] }, path: PropertyKey[] = []) => {
    for (const issue of err.issues) {
      if (issue.code === "invalid_union" && issue.errors.length) {
        for (const sub of issue.errors) {
          processError({ issues: sub }, [...path, ...issue.path]);
        }
      } else if (issue.code === "invalid_key" || issue.code === "invalid_element") {
        processError({ issues: issue.issues }, [...path, ...issue.path]);
      } else {
        const key = toDotPath([...path, ...issue.path]);
        node<U[]>(grouped, key, () => []).push(mapper(issue));
      }
    }
  };
  processError(error);
  return grouped;
}

export function filterError<T>(
  error: $ZodError<T>,
  predicate: (issue: $ZodIssue) => boolean
): $ZodError<T> | null {
  const matched = error.issues.filter(predicate);
  if (matched.length === 0) return null;
  const Ctor = (error as any)._zod?.constr ?? (error as any).constructor;
  if (typeof Ctor === "function" && Ctor !== Error && Ctor !== Object) {
    try {
      const cloned = new Ctor(matched);
      if (cloned && Array.isArray(cloned.issues)) {
        cloned.name = error.name;
        return cloned;
      }
    } catch {
      // fall through to $ZodError constructor when a custom subclass takes different args
    }
  }
  const fallback = new $ZodError(matched) as $ZodError<T>;
  fallback.name = error.name;
  return fallback;
}`,
      },
      {
        filePath: "packages/zod/src/v4/classic/external.ts",
        mode: "replace",
        anchor: `  treeifyError,
  prettifyError,
  formatError,
  flattenError,`,
        content: `  treeifyError,
  prettifyError,
  formatError,
  flattenError,
  groupErrorByPath,
  filterError,`,
      },
      {
        filePath: "packages/zod/src/v4/mini/external.ts",
        mode: "replace",
        anchor: `  treeifyError,
  prettifyError,
  formatError,
  flattenError,`,
        content: `  treeifyError,
  prettifyError,
  formatError,
  flattenError,
  groupErrorByPath,
  filterError,`,
      },
    ],
    mutationDescription:
      "Deliberately skip nested invalid_union/invalid_key/invalid_element recursion in groupErrorByPath and return an empty ZodError instead of null from filterError when zero issues match.",
    mutationEdits: [
      {
        filePath: "packages/zod/src/v4/core/errors.ts",
        mode: "replace",
        anchor: `    for (const issue of err.issues) {
      if (issue.code === "invalid_union" && issue.errors.length) {
        for (const sub of issue.errors) {
          processError({ issues: sub }, [...path, ...issue.path]);
        }
      } else if (issue.code === "invalid_key" || issue.code === "invalid_element") {
        processError({ issues: issue.issues }, [...path, ...issue.path]);
      } else {
        const key = toDotPath([...path, ...issue.path]);
        node<U[]>(grouped, key, () => []).push(mapper(issue));
      }
    }`,
        content: `    for (const issue of err.issues) {
      const key = toDotPath([...path, ...issue.path]);
      node<U[]>(grouped, key, () => []).push(mapper(issue));
    }`,
      },
      {
        filePath: "packages/zod/src/v4/core/errors.ts",
        mode: "replace",
        anchor: `  const matched = error.issues.filter(predicate);
  if (matched.length === 0) return null;`,
        content: `  const matched = error.issues.filter(predicate);`,
      },
    ],
    featureTestContent: `import { expect, expectTypeOf, test } from "vitest";
import * as z from "zod/v4";
import * as zm from "zod/v4-mini";

test("groupErrorByPath groups nested object, array, union, and root issues", () => {
  const schema = z.object({
    user: z.object({ name: z.string().min(3) }),
    tags: z.array(z.number()),
    item: z.union([z.object({ kind: z.literal("a") }), z.object({ kind: z.literal("b") })]),
  });

  const res = schema.safeParse({
    user: { name: "ab" },
    tags: ["bad"],
    item: { kind: "c" },
  });
  expect(res.success).toBe(false);
  if (!res.success) {
    const grouped = z.groupErrorByPath(res.error);
    expectTypeOf(grouped).toEqualTypeOf<Record<string, string[]>>();
    expect(grouped["user.name"]?.length).toBe(1);
    expect(grouped["tags[0]"]?.length).toBe(1);
    expect(grouped["item.kind"]?.length).toBe(2);

    const mapped = zm.groupErrorByPath(res.error, (iss) => iss.code);
    expectTypeOf(mapped).toEqualTypeOf<Record<string, z.core.$ZodIssueCode[]>>();
    expect(mapped["tags[0]"]).toEqual(["invalid_type"]);
  }

  const rootRes = z.string().refine(() => false, "root fail").safeParse("ok");
  expect(rootRes.success).toBe(false);
  if (!rootRes.success) {
    expect(z.groupErrorByPath(rootRes.error)[""]).toEqual(["root fail"]);
    expect(zm.groupErrorByPath(rootRes.error, (iss) => iss.code)[""]).toEqual(["custom"]);
  }
});

test("groupErrorByPath guards prototype property names safely", () => {
  const err = new z.ZodError([
    { code: "custom", path: ["__proto__"], message: "proto error" },
    { code: "custom", path: ["constructor"], message: "ctor error" },
    { code: "custom", path: ["toString"], message: "toString error" },
  ]);
  const grouped = z.groupErrorByPath(err);
  expect(Object.prototype.hasOwnProperty.call(grouped, "__proto__")).toBe(true);
  expect(Object.getOwnPropertyDescriptor(grouped, "__proto__")?.value).toEqual(["proto error"]);
  expect(Object.prototype.hasOwnProperty.call(grouped, "constructor")).toBe(true);
  expect(grouped["constructor"]).toEqual(["ctor error"]);
  expect(Object.prototype.hasOwnProperty.call(grouped, "toString")).toBe(true);
  expect(grouped["toString"]).toEqual(["toString error"]);
});

test("filterError returns a cloned error or null without mutating original", () => {
  const schema = z.object({
    a: z.string(),
    b: z.number(),
    c: z.boolean(),
  });
  const res = schema.safeParse({ a: 1, b: "x", c: "y" });
  expect(res.success).toBe(false);
  if (!res.success) {
    const originalCount = res.error.issues.length;
    const onlyA = z.filterError(res.error, (iss) => iss.path[0] === "a");
    expect(onlyA).not.toBeNull();
    expect(onlyA).toBeInstanceOf(z.ZodError);
    expect(onlyA?.issues).toHaveLength(1);
    expect(onlyA?.issues[0]?.path).toEqual(["a"]);
    expect(res.error.issues).toHaveLength(originalCount);

    const none = zm.filterError(res.error, () => false);
    expect(none).toBeNull();
  }
});
`,
    instructionMarkdown: `# Task: Error Grouping & Filtering Utilities (\`groupErrorByPath()\` and \`filterError()\`)

## Summary
Add \`groupErrorByPath\` and \`filterError\` to \`packages/zod/src/v4/core/errors.ts\` and re-export them from \`v4/core\`, \`v4/classic\`, and \`v4/mini\`. These utilities allow callers to index error messages/mapped issues by dot-path strings and derive filtered \`ZodError\` instances without mutating the original error.

## Starting Repository
- Repository: \`https://github.com/colinhacks/zod\`
- Base commit: \`${ZOD_BASE_COMMIT}\` (\`v4.6.7\`)
- Target surfaces: \`packages/zod/src/v4/core\`, \`packages/zod/src/v4/classic\`, \`packages/zod/src/v4/mini\`

## Requirements
1. Implement \`groupErrorByPath\` in \`packages/zod/src/v4/core/errors.ts\`:
   - Signature overloads matching \`formatError\` / \`treeifyError\`:
     - \`groupErrorByPath<T>(error: $ZodError<T>): Record<string, string[]>\`
     - \`groupErrorByPath<T, U>(error: $ZodError<T>, mapper?: (issue: $ZodIssue) => U): Record<string, U[]>\`
   - Recursively unpack nested \`invalid_union\` (when \`issue.errors.length > 0\`), \`invalid_key\`, and \`invalid_element\` issues by prepending \`issue.path\`, matching \`treeifyError\`/\`formatError\`.
   - Group each leaf issue under \`toDotPath(fullPath)\` (producing \`""\` for root-level issues).
   - Guard against prototype-property collisions (\`__proto__\`, \`constructor\`, \`toString\`) by creating own properties rather than mutating \`Object.prototype\`.
2. Implement \`filterError\` in \`packages/zod/src/v4/core/errors.ts\`:
   - Signature: \`filterError<T>(error: $ZodError<T>, predicate: (issue: $ZodIssue) => boolean): $ZodError<T> | null\`
   - Returns \`null\` if no issues match \`predicate\`.
   - Otherwise returns a new error instance containing only matching issues, preserving the input error's class/prototype (e.g. \`ZodError\`) and \`name\` without mutating the original \`error\`.
3. Re-export \`groupErrorByPath\` and \`filterError\` from \`packages/zod/src/v4/classic/external.ts\` and \`packages/zod/src/v4/mini/external.ts\` (and \`core/index.ts\` via \`export * from "./errors.js"\`).

## Acceptance Criteria
- \`z.groupErrorByPath(err)\` groups root (\`""\`), nested object (\`"user.name"\`), array (\`"tags[0]"\`), and union branch errors accurately.
- \`zm.groupErrorByPath(err, (iss) => iss.code)\` infers \`Record<string, $ZodIssueCode[]>\`.
- Keys named \`__proto__\`, \`constructor\`, and \`toString\` are recorded as own enumerable properties on the returned object.
- \`z.filterError(err, pred)\` returns a \`ZodError\` when >= 1 issue matches, \`null\` when 0 match, and leaves \`err.issues\` untouched.

## Edge Cases
- Empty union \`errors: []\` (e.g., multiple-match \`xor\`) falls through as a leaf issue rather than dropping silently.
- Special characters in path keys use \`toDotPath\` quoting rules.

## Non-goals
- Do not modify \`packages/zod/src/v3\`.
- Do not change existing behavior of \`flattenError\`, \`formatError\`, \`treeifyError\`, or \`prettifyError\`.
`,
  },
  {
    id: "zod-string-collapse-whitespace",
    packageName: "innodata-zod/zod-string-collapse-whitespace",
    title: "Add collapseWhitespace() string normalization check and ZodString method",
    description:
      "Add _collapseWhitespace(options?: { trim?: boolean }) overwrite check in core, expose collapseWhitespace in classic and mini checks, and add .collapseWhitespace(options?) on _ZodString.",
    difficulty: "small",
    targetSurface: "v4 core + classic + mini",
    keywords: ["zod", "typescript", "string", "whitespace", "normalization"],
    sourcePaths: [
      "packages/zod/src/v4/core/api.ts",
      "packages/zod/src/v4/classic/checks.ts",
      "packages/zod/src/v4/classic/schemas.ts",
      "packages/zod/src/v4/mini/checks.ts",
    ],
    relatedTestPaths: [
      "packages/zod/src/v4/classic/tests/string.test.ts",
      "packages/zod/src/v4/mini/tests/string.test.ts",
    ],
    publicSurface: [
      "core._collapseWhitespace",
      "classic z.collapseWhitespace",
      "classic ZodString.prototype.collapseWhitespace",
      "mini z.collapseWhitespace",
    ],
    behaviourToAdd:
      "Collapse consecutive whitespace characters (/\\s+/g) into single ASCII spaces, trimming leading/trailing whitespace by default (trim: true) or preserving single leading/trailing spaces when trim: false.",
    compatibilityRisks: [
      "Must compose properly with chained length checks (min/max) and other overwrite checks (toLowerCase/slugify) in both runtime and AOT compile mode.",
      "Must handle Unicode whitespace (tabs, newlines, NBSP) uniformly via /\\s+/g.",
    ],
    absentSymbolsToVerify: ["_collapseWhitespace", "collapseWhitespace"],
    featureTestRepoPath: "packages/zod/src/v4/classic/tests/string-collapse-whitespace.test.ts",
    failToPassTests: ["packages/zod/src/v4/classic/tests/string-collapse-whitespace.test.ts"],
    passToPassTests: [
      "packages/zod/src/v4/classic/tests/string.test.ts",
      "packages/zod/src/v4/mini/tests/string.test.ts",
    ],
    rubric: scoreRubric({
      clarity: 2,
      scope: 2,
      testability: 2,
      repositoryFit: 2,
      regressionRisk: 2,
      reproducibility: 2,
      notes: "Follows exact _trim/_slugify overwrite check pattern, automatically AOT-compilable.",
    }),
    referenceEdits: [
      {
        filePath: "packages/zod/src/v4/core/api.ts",
        mode: "insertAfter",
        anchor: `// slugify
// @__NO_SIDE_EFFECTS__
export function _slugify(): checks.$ZodCheckOverwrite<string> {
  return _overwrite((input) => util.slugify(input));
}`,
        content: `
// collapseWhitespace
export interface $ZodCollapseWhitespaceOptions {
  trim?: boolean | undefined;
}
// @__NO_SIDE_EFFECTS__
export function _collapseWhitespace(options?: $ZodCollapseWhitespaceOptions): checks.$ZodCheckOverwrite<string> {
  const shouldTrim = options?.trim ?? true;
  return _overwrite((input) => {
    const collapsed = input.replace(/\\s+/g, " ");
    return shouldTrim ? collapsed.trim() : collapsed;
  });
}`,
      },
      {
        filePath: "packages/zod/src/v4/classic/checks.ts",
        mode: "replace",
        anchor: `  _slugify as slugify,`,
        content: `  _slugify as slugify,
  _collapseWhitespace as collapseWhitespace,`,
      },
      {
        filePath: "packages/zod/src/v4/mini/checks.ts",
        mode: "replace",
        anchor: `  _toUpperCase as toUpperCase,`,
        content: `  _toUpperCase as toUpperCase,
  _collapseWhitespace as collapseWhitespace,`,
      },
      {
        filePath: "packages/zod/src/v4/classic/schemas.ts",
        mode: "replace",
        anchor: `  slugify(): this;
}`,
        content: `  slugify(): this;
  collapseWhitespace(options?: core.$ZodCollapseWhitespaceOptions): this;
}`,
      },
      {
        filePath: "packages/zod/src/v4/classic/schemas.ts",
        mode: "replace",
        anchor: `      slugify() {
        return this.check(checks.slugify());
      },`,
        content: `      slugify() {
        return this.check(checks.slugify());
      },
      collapseWhitespace(options) {
        return this.check(checks.collapseWhitespace(options));
      },`,
      },
    ],
    mutationDescription:
      "Deliberately replace only space literals (/ +/g) instead of all whitespace (/\\s+/g) and always trim even when trim is false.",
    mutationEdits: [
      {
        filePath: "packages/zod/src/v4/core/api.ts",
        mode: "replace",
        anchor: `  const shouldTrim = options?.trim ?? true;
  return _overwrite((input) => {
    const collapsed = input.replace(/\\s+/g, " ");
    return shouldTrim ? collapsed.trim() : collapsed;
  });`,
        content: `  const shouldTrim = options?.trim ?? true;
  return _overwrite((input) => {
    const collapsed = input.replace(/ +/g, " ");
    return shouldTrim ? collapsed.trim() : collapsed.trim();
  });`,
      },
    ],
    featureTestContent: `import { expect, test } from "vitest";
import * as z from "zod/v4";
import * as zm from "zod/v4-mini";

test("classic string.collapseWhitespace() collapses runs and trims by default", () => {
  const s = z.string().collapseWhitespace();
  expect(s.parse("  hello   world  ")).toBe("hello world");
  expect(s.parse("a\\t\\n  b\\u00a0\\u00a0c")).toBe("a b c");
  expect(s.parse("   \\t\\n   ")).toBe("");
  expect(s.parse("")).toBe("");
});

test("collapseWhitespace({ trim: false }) preserves single leading/trailing spaces", () => {
  const s = z.string().collapseWhitespace({ trim: false });
  expect(s.parse("   hello   world   ")).toBe(" hello world ");
  expect(s.parse("\\t\\nfoo\\r\\n\\t")).toBe(" foo ");
  expect(s.parse("   ")).toBe(" ");
});

test("composes with min/max/toLowerCase, standalone z.collapseWhitespace, mini, and compile", () => {
  const chained = z.string().collapseWhitespace().min(5).toLowerCase();
  expect(chained.parse("  FOO   BAR  ")).toBe("foo bar");
  expect(chained.safeParse("  hi  ").success).toBe(false);

  const standalone = z.string().check(z.collapseWhitespace({ trim: true }));
  expect(standalone.parse("  one  two ")).toBe("one two");

  const miniSchema = zm.string().check(zm.collapseWhitespace());
  expect(miniSchema.parse("  alpha\\n\\tbeta  ")).toBe("alpha beta");

  const compiled = z.compile(z.string().collapseWhitespace());
  expect(compiled.parse("  compiled\\t  string  ")).toBe("compiled string");
});
`,
    instructionMarkdown: `# Task: String Whitespace Collapsing (\`collapseWhitespace()\`)

## Summary
Add a \`collapseWhitespace\` overwrite check and \`ZodString\` method to Zod v4 (\`core\`, \`classic\`, and \`mini\`). It normalizes consecutive whitespace runs (\`\\s+\`) into single ASCII spaces and trims leading/trailing whitespace by default.

## Starting Repository
- Repository: \`https://github.com/colinhacks/zod\`
- Base commit: \`${ZOD_BASE_COMMIT}\` (\`v4.6.7\`)
- Target surfaces: \`packages/zod/src/v4/core\`, \`packages/zod/src/v4/classic\`, \`packages/zod/src/v4/mini\`

## Requirements
1. In \`packages/zod/src/v4/core/api.ts\`, define \`$ZodCollapseWhitespaceOptions\` (\`{ trim?: boolean | undefined }\`) and \`_collapseWhitespace(options?: $ZodCollapseWhitespaceOptions): checks.$ZodCheckOverwrite<string>\` using \`_overwrite\`.
2. Re-export \`collapseWhitespace\` from \`packages/zod/src/v4/classic/checks.ts\` and \`packages/zod/src/v4/mini/checks.ts\`.
3. Add \`.collapseWhitespace(options?: core.$ZodCollapseWhitespaceOptions): this\` to \`_ZodString\` in \`packages/zod/src/v4/classic/schemas.ts\`.
4. Normalization semantics:
   - Replace every run of one or more whitespace characters (\`/\\s+/g\`) with a single ASCII space \`" "\`.
   - When \`options?.trim\` is \`true\` or \`undefined\` (default), trim leading and trailing whitespace.
   - When \`options?.trim\` is \`false\`, do not trim, so leading/trailing whitespace runs collapse to a single \`" "\`.
5. Ensure compatibility with chained string checks (\`.min()\`, \`.max()\`, \`.toLowerCase()\`) and \`z.compile()\`.

## Acceptance Criteria
- \`z.string().collapseWhitespace().parse("  hello\\t\\n  world  ")\` returns \`"hello world"\`.
- \`z.string().collapseWhitespace({ trim: false }).parse("   hello   world   ")\` returns \`" hello world "\`.
- Whitespace-only input \`"   \\t\\n   "\` returns \`""\` with default \`trim: true\` and \`" "\` with \`trim: false\`.
- \`zm.string().check(zm.collapseWhitespace())\` works in \`zod/v4-mini\`.
- \`z.compile(z.string().collapseWhitespace())\` produces identical output.

## Edge Cases
- Empty string \`""\` returns \`""\` regardless of \`trim\`.
- Non-ASCII Unicode whitespace (such as non-breaking space \`\\u00a0\`) is collapsed to \`" "\`.

## Non-goals
- Do not modify \`packages/zod/src/v3\`.
- Do not change existing \`trim()\` or \`slugify()\` behavior.
`,
  },
  {
    id: "zod-object-rename",
    packageName: "innodata-zod/zod-object-rename",
    title: "Add ZodObject .rename() method with key collision checks and static type mapping",
    description:
      "Add util.rename() in v4/core/util.ts and .rename(mapping) on ZodObject in v4/classic/schemas.ts with full TypeScript RenameShape type mapping, swap support, and collision guards.",
    difficulty: "large",
    targetSurface: "v4 core + classic",
    keywords: ["zod", "typescript", "object", "rename", "schema"],
    sourcePaths: [
      "packages/zod/src/v4/core/util.ts",
      "packages/zod/src/v4/classic/schemas.ts",
    ],
    relatedTestPaths: [
      "packages/zod/src/v4/classic/tests/object.test.ts",
      "packages/zod/src/v4/classic/tests/pickomit.test.ts",
    ],
    publicSurface: ["core.util.rename", "core.util.Rename", "classic ZodObject.prototype.rename"],
    behaviourToAdd:
      "Return a new ZodObject whose shape keys are renamed according to a validated mapping object, preserving field schemas, optionality, defaults, and object catchall/strict/loose config while inferring the renamed TypeScript output/input types.",
    compatibilityRisks: [
      "Must reject unknown source keys, empty/non-string target keys, duplicate target keys, collisions with unrenamed keys, and object schemas containing refinements (matching .pick()/.omit()).",
      "Must allow key swaps such as `{ a: 'b', b: 'a' }` because both keys are renamed.",
      "Must preserve lazy property descriptors on shape without prematurely materializing cyclic/deferred subtrees.",
    ],
    absentSymbolsToVerify: ["export function rename(", "export type Rename<"],
    featureTestRepoPath: "packages/zod/src/v4/classic/tests/object-rename.test.ts",
    failToPassTests: ["packages/zod/src/v4/classic/tests/object-rename.test.ts"],
    passToPassTests: [
      "packages/zod/src/v4/classic/tests/object.test.ts",
      "packages/zod/src/v4/classic/tests/pickomit.test.ts",
    ],
    rubric: scoreRubric({
      clarity: 2,
      scope: 2,
      testability: 2,
      repositoryFit: 2,
      regressionRisk: 2,
      reproducibility: 2,
      notes: "High-value schema composition feature with strict TypeScript type-level verification.",
    }),
    referenceEdits: [
      {
        filePath: "packages/zod/src/v4/core/util.ts",
        mode: "insertAfter",
        anchor: `  return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] })) as any;
}`,
        content: `

export type Rename<
  Shape extends schemas.$ZodLooseShape,
  Mapping extends Partial<Record<keyof Shape, string>>,
> = Flatten<{
  [K in keyof Shape as K extends keyof Mapping
    ? Mapping[K] extends string
      ? Mapping[K]
      : K
    : K]: Shape[K];
}>;

export function rename(schema: schemas.$ZodObject, mapping: Record<string, string>): any {
  if (!isPlainObject(mapping)) {
    throw new Error("Invalid input to .rename(): expected a plain object");
  }
  const currDef = schema._zod.def;
  const checks = currDef.checks;
  if (checks && checks.length > 0) {
    throw new Error(".rename() cannot be used on object schemas containing refinements");
  }

  const raw = sourceShape(schema);
  const renameMap = new Map<PropertyKey, string>();
  const targetOwners = new Map<string, PropertyKey>();

  for (const oldKey of Reflect.ownKeys(mapping)) {
    if (!Object.getOwnPropertyDescriptor(raw, oldKey)?.enumerable) {
      throw new Error(\`Unrecognized key in .rename(): "\${String(oldKey)}"\`);
    }
    const newKey = (mapping as any)[oldKey];
    if (typeof newKey !== "string" || newKey.length === 0) {
      throw new Error(\`Invalid target key in .rename() for "\${String(oldKey)}": expected a non-empty string\`);
    }
    if (newKey === "__proto__") {
      throw new Error('Reserved target key "__proto__" is not allowed in .rename()');
    }
    if (targetOwners.has(newKey)) {
      throw new Error(\`Duplicate target key in .rename(): "\${newKey}"\`);
    }
    targetOwners.set(newKey, oldKey);
    renameMap.set(oldKey, newKey);
  }

  for (const existingKey of Reflect.ownKeys(raw)) {
    if (!Object.getOwnPropertyDescriptor(raw, existingKey)?.enumerable) continue;
    if (!renameMap.has(existingKey) && typeof existingKey === "string" && targetOwners.has(existingKey)) {
      throw new Error(\`Target key "\${existingKey}" in .rename() collides with an existing unrenamed key\`);
    }
  }

  const newShape: Writeable<schemas.$ZodShape> = {};
  for (const key of Reflect.ownKeys(raw)) {
    const desc = Object.getOwnPropertyDescriptor(raw, key);
    if (!desc?.enumerable) continue;
    const outKey = renameMap.get(key) ?? key;
    if (desc.get) {
      deferProp(newShape, outKey, () => (schema._zod.def.shape as any)[key]);
    } else {
      putProp(newShape, outKey, desc.value);
    }
  }

  return clone(schema, mergeDefs(currDef, { shape: newShape, checks: [] })) as any;
}`,
      },
      {
        filePath: "packages/zod/src/v4/classic/schemas.ts",
        mode: "replace",
        anchor: `  omit<M extends util.Mask<keyof Shape>>(
    mask: M & Record<Exclude<keyof M, keyof Shape>, never>
  ): ZodObject<util.Flatten<Omit<Shape, Extract<keyof Shape, keyof M>>>, Config>;`,
        content: `  omit<M extends util.Mask<keyof Shape>>(
    mask: M & Record<Exclude<keyof M, keyof Shape>, never>
  ): ZodObject<util.Flatten<Omit<Shape, Extract<keyof Shape, keyof M>>>, Config>;

  rename<const M extends Partial<Record<keyof Shape, string>>>(
    mapping: M & { [K in keyof M]: K extends keyof Shape ? (undefined extends M[K] ? never : string) : never }
  ): ZodObject<util.Rename<Shape, M> extends infer R extends core.$ZodShape ? R : core.$ZodShape, Config>;`,
      },
      {
        filePath: "packages/zod/src/v4/classic/schemas.ts",
        mode: "replace",
        anchor: `    omit(mask) {
      return util.omit(this, mask);
    },`,
        content: `    omit(mask) {
      return util.omit(this, mask);
    },
    rename(mapping) {
      return util.rename(this, mapping as Record<string, string>);
    },`,
      },
    ],
    mutationDescription:
      "Deliberately skip collision detection against existing unrenamed keys and duplicate targets in util.rename(), silently overwriting fields.",
    mutationEdits: [
      {
        filePath: "packages/zod/src/v4/core/util.ts",
        mode: "replace",
        anchor: `    if (targetOwners.has(newKey)) {
      throw new Error(\`Duplicate target key in .rename(): "\${newKey}"\`);
    }
    targetOwners.set(newKey, oldKey);
    renameMap.set(oldKey, newKey);
  }

  for (const existingKey of Reflect.ownKeys(raw)) {
    if (!Object.getOwnPropertyDescriptor(raw, existingKey)?.enumerable) continue;
    if (!renameMap.has(existingKey) && typeof existingKey === "string" && targetOwners.has(existingKey)) {
      throw new Error(\`Target key "\${existingKey}" in .rename() collides with an existing unrenamed key\`);
    }
  }`,
        content: `    targetOwners.set(newKey, oldKey);
    renameMap.set(oldKey, newKey);
  }`,
      },
    ],
    featureTestContent: `import { expect, expectTypeOf, test } from "vitest";
import * as z from "zod/v4";

test("ZodObject.rename() renames fields, preserves schemas, defaults, and optionality", () => {
  const User = z.object({
    first_name: z.string(),
    last_name: z.string().optional(),
    role: z.string().default("member"),
    age: z.number(),
  });

  const Renamed = User.rename({
    first_name: "firstName",
    last_name: "lastName",
  });

  type Out = z.infer<typeof Renamed>;
  expectTypeOf<Out>().toEqualTypeOf<{
    firstName: string;
    lastName?: string | undefined;
    role: string;
    age: number;
  }>();

  expect(Renamed.parse({ firstName: "Ada", age: 30 })).toEqual({
    firstName: "Ada",
    role: "member",
    age: 30,
  });
  expect(Renamed.safeParse({ first_name: "Ada", age: 30 }).success).toBe(false);
  expect(User.parse({ first_name: "Ada", age: 30 })).toEqual({
    first_name: "Ada",
    role: "member",
    age: 30,
  });
});

test("ZodObject.rename() supports key swaps and preserves strict/loose/catchall config", () => {
  const Pair = z.strictObject({ a: z.string(), b: z.number() });
  const Swapped = Pair.rename({ a: "b", b: "a" });

  expectTypeOf<z.infer<typeof Swapped>>().toEqualTypeOf<{ b: string; a: number }>();
  expect(Swapped.parse({ b: "hello", a: 42 })).toEqual({ b: "hello", a: 42 });
  expect(Swapped.safeParse({ b: "hello", a: 42, extra: true }).success).toBe(false);

  const json = z.toJSONSchema(Swapped);
  expect(json.required?.slice().sort()).toEqual(["a", "b"]);
  expect((json.properties?.a as any)?.type).toBe("number");
  expect((json.properties?.b as any)?.type).toBe("string");

  const Mixed = z.object({ 0: z.string(), keep: z.boolean() }).rename({ 0: "first" });
  expectTypeOf<z.infer<typeof Mixed>>().toEqualTypeOf<{ first: string; keep: boolean }>();
  expect(Mixed.parse({ first: "ok", keep: true })).toEqual({ first: "ok", keep: true });
});

test("ZodObject.rename() rejects unknown keys, collisions, duplicate targets, and refinements", () => {
  const Base = z.object({ a: z.string(), b: z.number() });
  expect(() => Base.rename({ missing: "c" } as any)).toThrow(/Unrecognized key/);
  expect(() => Base.rename({ a: "b" })).toThrow(/collides/);
  expect(() => Base.rename({ a: "x", b: "x" })).toThrow(/Duplicate target key/);
  expect(() => Base.rename({ a: "" })).toThrow(/non-empty string/);
  expect(() => Base.rename({ a: "__proto__" })).toThrow(/__proto__/);

  const Refined = Base.refine((v) => v.a.length > 0);
  expect(() => Refined.rename({ a: "a2" })).toThrow(/refinements/);
});
`,
    instructionMarkdown: `# Task: Object Schema Key Renaming (\`ZodObject.prototype.rename()\`)

## Summary
Add a \`.rename(mapping)\` method to \`ZodObject\` (backed by \`util.rename()\` in \`packages/zod/src/v4/core/util.ts\`) that returns a new \`ZodObject\` with selected keys renamed while preserving each field's schema, optionality, defaults, and object configuration (\`strip\`, \`strict\`, \`loose\`, \`catchall\`), along with accurate TypeScript type inference.

## Starting Repository
- Repository: \`https://github.com/colinhacks/zod\`
- Base commit: \`${ZOD_BASE_COMMIT}\` (\`v4.6.7\`)
- Target surfaces: \`packages/zod/src/v4/core/util.ts\`, \`packages/zod/src/v4/classic/schemas.ts\`

## Requirements
1. In \`packages/zod/src/v4/core/util.ts\`, export type \`Rename<Shape, Mapping>\` and function \`rename(schema, mapping)\`:
   - Preserves \`schema._zod.def\` configuration (\`catchall\`, etc.) and lazy property descriptors on \`shape\`.
   - Throws an \`Error\` if \`mapping\` is not a plain object.
   - Throws an \`Error\` if \`schema\` has attached refinements (\`checks\`), matching \`.pick()\` and \`.omit()\`.
   - Throws an \`Error\` if any source key in \`mapping\` does not exist as an enumerable key in \`schema\`'s shape.
   - Throws an \`Error\` if any target key is not a non-empty string or is the reserved \`"__proto__"\` key.
   - Throws an \`Error\` if two source keys map to the same target key.
   - Throws an \`Error\` if a target key collides with an existing unrenamed key in the shape.
   - Allows swapping keys (e.g., \`{ a: "b", b: "a" }\`) because both \`a\` and \`b\` are being renamed.
   - Does not mutate the original \`schema\`.
2. In \`packages/zod/src/v4/classic/schemas.ts\`, add \`rename\` to \`ZodObject\`'s TypeScript interface and constructor methods:
   \`\`\`ts
   rename<const M extends Partial<Record<keyof Shape, string>>>(
     mapping: M & Record<Exclude<keyof M, keyof Shape>, never>
   ): ZodObject<util.Rename<Shape, M>, Config>;
   \`\`\`

## Acceptance Criteria
- \`User.rename({ first_name: "firstName" })\` updates both runtime parsing and \`z.infer<typeof Renamed>\` statically, preserving defaults/optionality.
- \`z.strictObject({ a: z.string(), b: z.number() }).rename({ a: "b", b: "a" })\` swaps types/schemas and keeps strict unknown-key rejection.
- \`z.toJSONSchema(Renamed)\` reflects the renamed property names and \`required\` keys.
- Invalid mappings (unknown source key, collision with unrenamed key, duplicate target key, empty target string, or refined object schema) throw descriptive \`Error\`s at construction time.

## Edge Cases
- Empty mapping \`{}\` returns an equivalent cloned \`ZodObject\`.
- Optional and defaulted fields keep their exact input/output optionality.

## Non-goals
- Do not modify \`packages/zod/src/v3\`.
- Do not strip or rename keys on nested child objects recursively.
`,
  },
];

export function getBlueprintById(taskId: string): TaskBlueprint {
  const found = ZOD_TASK_BLUEPRINTS.find((b) => b.id === taskId);
  if (!found) {
    throw new Error(
      `Unknown task id "${taskId}". Available: ${ZOD_TASK_BLUEPRINTS.map((b) => b.id).join(", ")}`
    );
  }
  return found;
}
