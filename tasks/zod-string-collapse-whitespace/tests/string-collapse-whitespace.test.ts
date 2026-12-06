import { expect, test } from "vitest";
import * as z from "zod/v4";
import * as zm from "zod/v4-mini";

test("classic string.collapseWhitespace() collapses runs and trims by default", () => {
  const s = z.string().collapseWhitespace();
  expect(s.parse("  hello   world  ")).toBe("hello world");
  expect(s.parse("a\t\n  b\u00a0\u00a0c")).toBe("a b c");
  expect(s.parse("   \t\n   ")).toBe("");
  expect(s.parse("")).toBe("");
});

test("collapseWhitespace({ trim: false }) preserves single leading/trailing spaces", () => {
  const s = z.string().collapseWhitespace({ trim: false });
  expect(s.parse("   hello   world   ")).toBe(" hello world ");
  expect(s.parse("\t\nfoo\r\n\t")).toBe(" foo ");
  expect(s.parse("   ")).toBe(" ");
});

test("composes with min/max/toLowerCase, standalone z.collapseWhitespace, mini, and compile", () => {
  const chained = z.string().collapseWhitespace().min(5).toLowerCase();
  expect(chained.parse("  FOO   BAR  ")).toBe("foo bar");
  expect(chained.safeParse("  hi  ").success).toBe(false);

  const standalone = z.string().check(z.collapseWhitespace({ trim: true }));
  expect(standalone.parse("  one  two ")).toBe("one two");

  const miniSchema = zm.string().check(zm.collapseWhitespace());
  expect(miniSchema.parse("  alpha\n\tbeta  ")).toBe("alpha beta");

  const compiled = z.compile(z.string().collapseWhitespace());
  expect(compiled.parse("  compiled\t  string  ")).toBe("compiled string");
});
