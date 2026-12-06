import { expect, expectTypeOf, test } from "vitest";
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

test("custom key selector `by` and abort/error options", () => {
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
