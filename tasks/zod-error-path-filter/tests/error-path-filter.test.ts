import { expect, expectTypeOf, test } from "vitest";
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
