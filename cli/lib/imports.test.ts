import { describe, expect, test } from "bun:test";
import { listImports, pruneUnusedImports } from "./imports";

describe("pruneUnusedImports", () => {
  test("drops unused names and empty imports, keeps side effects", () => {
    const code = [
      '"use client";',
      "",
      'import "./globals.css";',
      'import { a, b as c, type D } from "x";',
      'import E from "e";',
      'import * as F from "f";',
      "",
      "a(); let d: D;",
    ].join("\n");
    expect(pruneUnusedImports(code)).toBe(
      [
        '"use client";',
        "",
        'import "./globals.css";',
        'import { a, type D } from "x";',
        "",
        "a(); let d: D;",
      ].join("\n"),
    );
  });

  test("multi-line imports and JSX usage", () => {
    const code =
      'import {\n  Card,\n  CardTitle,\n} from "@/ui";\n\nexport const x = <Card />;';
    expect(pruneUnusedImports(code)).toBe(
      'import { Card } from "@/ui";\n\nexport const x = <Card />;',
    );
  });

  test("a name only in a comment or as a property is unused", () => {
    const code =
      'import { Foo, bar } from "x";\n/** See {@link Foo}. */\n// Foo\nobj.bar();';
    expect(pruneUnusedImports(code)).toBe(
      "/** See {@link Foo}. */\n// Foo\nobj.bar();",
    );
  });

  test("a spread counts as a use", () => {
    const code = 'import { a, b } from "x";\n<A {...a} />; f(...b);';
    expect(pruneUnusedImports(code)).toBe(code);
  });

  test("default plus named", () => {
    const code = 'import React, { useState } from "react";\nuseState();';
    expect(pruneUnusedImports(code)).toBe(
      'import { useState } from "react";\nuseState();',
    );
  });

  test("unchanged files come back byte for byte", () => {
    const code = 'import {\n  a,\n  b,\n} from "x";\na(b);';
    expect(pruneUnusedImports(code)).toBe(code);
  });
});

describe("listImports", () => {
  test("imports, re-exports, side effects and dynamic imports", () => {
    const code = [
      'import a from "a";',
      'import type { B } from "b";',
      'import {\n  c,\n} from "@/c";',
      'import "./d.css";',
      'export * from "./e";',
      'export { f } from "./f";',
      'const g = await import("g");',
    ].join("\n");
    expect(listImports(code).sort()).toEqual(
      ["./d.css", "./e", "./f", "@/c", "a", "b", "g"].sort(),
    );
  });
});
