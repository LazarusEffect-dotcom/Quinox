import { expect, expectTypeOf, test } from "vitest";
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
