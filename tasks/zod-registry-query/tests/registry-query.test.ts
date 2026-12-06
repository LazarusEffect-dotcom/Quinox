import { expect, expectTypeOf, test } from "vitest";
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
