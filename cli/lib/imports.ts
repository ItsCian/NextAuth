/**
 * Import clean-up after feature code has been cut: drops the imports that
 * nothing uses any more, and lists what each file imports.
 */

/**
 * An `import … from "…"` statement, over one or more lines. The clause is
 * kept narrow (default, `{ … }`, `* as x`) so a side-effect import such as
 * `import "./globals.css"` is never swallowed into the next statement.
 */
const IMPORT =
  /^import\s+(type\s+)?((?:[\w$]+\s*,\s*)?(?:\{[^}]*\}|\*\s+as\s+[\w$]+|[\w$]+))\s+from\s+(["'][^"']+["']);?[ \t]*\n?/gm;

/** One imported name: as written, and the local name it binds. */
interface Specifier {
  /** Text inside the braces, e.g. `type Foo` or `bar as baz`. */
  text: string;
  /** The name the file uses, e.g. `baz`. */
  local: string;
}

/** Splits an import clause into its default, namespace and named parts. */
function parseClause(clause: string) {
  let defaultName: string | null = null;
  let namespace: string | null = null;
  const named: Specifier[] = [];

  const braces = clause.match(/\{([^}]*)\}/);
  const rest = clause
    .replace(/\{[^}]*\}/, "")
    .replace(/,/g, " ")
    .trim();
  const star = rest.match(/\*\s+as\s+([\w$]+)/);
  if (star) namespace = star[1];
  else if (rest) defaultName = rest.split(/\s+/)[0];

  if (braces)
    for (const raw of braces[1].split(",")) {
      const text = raw.trim();
      if (!text) continue;
      const words = text.replace(/^type\s+/, "").split(/\s+as\s+/);
      named.push({ text, local: words[words.length - 1].trim() });
    }

  return { defaultName, namespace, named };
}

/**
 * Removes comments, so a name that only appears in a comment or JSDoc does
 * not count as used. Only whole-line `//` comments are removed: a `//`
 * later in a line may be inside a string such as a URL.
 */
function stripComments(code: string) {
  return code.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, "");
}

/**
 * Whether `name` is used as an identifier in `code`. A name after a single
 * dot is a property (`obj.name`), but after a spread (`...name`) it is used.
 */
function isUsed(name: string, code: string) {
  const escaped = name.replace(/\$/g, "\\$");
  return new RegExp(`(?<![\\w$])(?<![^.]\\.)${escaped}(?![\\w$])`).test(code);
}

/**
 * Drops the imported names a file no longer uses, and whole imports left
 * empty. Side-effect imports are always kept.
 *
 * @param code - A `.ts` or `.tsx` file's content.
 * @returns The content with unused imports removed. Imports that change are
 *   written on one line; run the formatter afterwards to reflow them.
 */
export function pruneUnusedImports(code: string): string {
  const body = stripComments(code.replace(IMPORT, ""));

  return code.replace(
    IMPORT,
    (statement, typeOnly: string | undefined, clause: string, source) => {
      const { defaultName, namespace, named } = parseClause(clause);
      const keepDefault = defaultName && isUsed(defaultName, body);
      const keepNamespace = namespace && isUsed(namespace, body);
      const keptNamed = named.filter((item) => isUsed(item.local, body));

      const unchanged =
        !!keepDefault === !!defaultName &&
        !!keepNamespace === !!namespace &&
        keptNamed.length === named.length;
      if (unchanged) return statement;

      const parts: string[] = [];
      if (keepDefault) parts.push(defaultName);
      if (keepNamespace) parts.push(`* as ${namespace}`);
      if (keptNamed.length)
        parts.push(`{ ${keptNamed.map((item) => item.text).join(", ")} }`);
      if (parts.length === 0) return "";

      return `import ${typeOnly ?? ""}${parts.join(", ")} from ${source};\n`;
    },
  );
}

/** Every module path a file imports or re-exports, in order. */
export function listImports(code: string): string[] {
  const sources: string[] = [];
  const pattern =
    /(?:^|[\s;])(?:import|export)\s[^"';]*?from\s+["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)|^import\s+["']([^"']+)["']/gm;
  for (const match of code.matchAll(pattern))
    sources.push(match[1] ?? match[2] ?? match[3]);
  return sources;
}
