import { describe, expect, test } from "bun:test";
import { applyMarkers, evaluate } from "./markers";

const on = { auth: true, otp: true, org: false };

describe("evaluate", () => {
  test("names, negation and AND", () => {
    expect(evaluate("auth", on)).toBe(true);
    expect(evaluate("!org", on)).toBe(true);
    expect(evaluate("auth org", on)).toBe(false);
    expect(evaluate("auth && !org", on)).toBe(true);
  });
  test("an unknown name throws", () => {
    expect(() => evaluate("orgs", on)).toThrow('Unknown feature "orgs"');
  });
});

describe("applyMarkers", () => {
  test("keeps a true block and drops a false one, markers included", () => {
    const text = [
      "a",
      "// #if auth",
      "b",
      "// #endif",
      "// #if org",
      "c",
      "// #endif",
      "d",
    ].join("\n");
    expect(applyMarkers(text, on)).toBe("a\nb\nd");
  });

  test("uncomments the #else branch when the condition is false", () => {
    const text = [
      "  // #if org",
      "  live(),",
      "  // #else",
      "  // other({",
      "  //   // nested comment",
      "  // }),",
      "  // #endif",
    ].join("\n");
    expect(applyMarkers(text, on)).toBe(
      "  other({\n    // nested comment\n  }),",
    );
  });

  test("drops the #else branch when the condition is true", () => {
    const text = "// #if auth\nx\n// #else\n// y\n// #endif";
    expect(applyMarkers(text, on)).toBe("x");
  });

  test("JSX, markdown and yaml comment styles", () => {
    const jsx =
      "{/* #if org */}\n<A />\n{/* #else */}\n{/* <B /> */}\n{/* #endif */}";
    expect(applyMarkers(jsx, on)).toBe("<B />");
    expect(
      applyMarkers("<!-- #if org -->\n- x\n<!-- #endif -->\n- y", on),
    ).toBe("- y");
    expect(applyMarkers("# #if org\nA: 1\n# #endif\nB: 2", on)).toBe("B: 2");
  });

  test("nested blocks need every enclosing condition", () => {
    const text = "// #if org\n// #if auth\nx\n// #endif\n// #endif\ny";
    expect(applyMarkers(text, on)).toBe("y");
  });

  test("unbalanced markers throw with the file and line", () => {
    expect(() => applyMarkers("// #if auth\nx", on, "f.ts")).toThrow(
      "Unclosed #if at f.ts:1",
    );
    expect(() => applyMarkers("x\n// #endif", on, "f.ts")).toThrow(
      "#endif without #if at f.ts:2",
    );
  });

  test("a markdown heading is not a marker", () => {
    expect(applyMarkers("## Features\n# #if auth\nx\n# #endif", on)).toBe(
      "## Features\nx",
    );
  });
});
