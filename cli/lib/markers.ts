/**
 * Feature markers: comment lines that keep or drop the code between them.
 *
 * ```ts
 * // #if passkey
 * passkeyClient(),
 * // #else
 * // somethingElse(),
 * // #endif
 * ```
 *
 * - The `#if` branch is live code in the template, so the template stays a
 *   working app with every feature on.
 * - The `#else` branch is commented out in the template. When the condition
 *   is false, its lines are uncommented (`// x` → `x`, `{/* x *\/}` → `x`).
 * - A condition is one or more names, each optionally negated with `!`, all
 *   of which must hold: `#if auth !otp`.
 * - Blocks nest. Marker lines themselves are always removed.
 *
 * Any comment style works, so the same markers fit every file type:
 * `// #if x`, `{/* #if x *\/}`, `/* #if x *\/`, `<!-- #if x -->`, `# #if x`.
 */

/** A marker line: its kind and, for `#if`, the condition. */
const MARKER =
  /^\s*(?:\/\/|\{\/\*|\/\*|<!--|#)\s*#(if|else|endif)\b\s*(.*?)\s*(?:\*\/\}|\*\/|-->)?\s*$/;

/** Ways a line in an `#else` branch can be commented out, tried in order. */
const COMMENTED = [
  /^(\s*)\{\/\*\s?(.*?)\s?\*\/\}\s*$/, // {/* <Jsx /> */}
  /^(\s*)<!--\s?(.*?)\s?-->\s*$/, // <!-- markdown -->
  /^(\s*)\/\/\s?(.*)$/, // // code
  /^(\s*)#\s?(.*)$/, // # yaml or env
];

/** Values of the condition names, such as `{ auth: true, otp: false }`. */
export type Conditions = Record<string, boolean>;

/**
 * Evaluates a marker condition.
 *
 * @throws On an unknown name, so a typo in a marker can't go unnoticed.
 */
export function evaluate(condition: string, conditions: Conditions): boolean {
  const terms = condition.split(/\s+|&&/).filter(Boolean);
  if (terms.length === 0) throw new Error("Empty #if condition");
  return terms.every((term) => {
    const negated = term.startsWith("!");
    const name = negated ? term.slice(1) : term;
    if (!(name in conditions))
      throw new Error(`Unknown feature "${name}" in #if`);
    return conditions[name] !== negated;
  });
}

/** Removes the comment around a line of an `#else` branch. */
function uncomment(line: string): string {
  if (!line.trim()) return line;
  for (const pattern of COMMENTED) {
    const match = line.match(pattern);
    if (match) return match[1] + match[2];
  }
  return line;
}

/**
 * Applies every marker in a file.
 *
 * @param text - The file's content.
 * @param conditions - Which features are on.
 * @param file - The file's path, for error messages.
 * @returns The content with each block kept, dropped or uncommented.
 * @throws On an `#else` or `#endif` without `#if`, or an unclosed `#if`.
 */
export function applyMarkers(
  text: string,
  conditions: Conditions,
  file = "file",
): string {
  if (!/#(if|else|endif)\b/.test(text)) return text;

  // One frame per open #if: whether its condition held, and whether we are
  // past its #else.
  const stack: { holds: boolean; inElse: boolean; line: number }[] = [];
  const out: string[] = [];
  const lines = text.split("\n");

  lines.forEach((line, index) => {
    const marker = line.match(MARKER);
    if (marker) {
      const [, kind, condition] = marker;
      const where = `${file}:${index + 1}`;
      if (kind === "if")
        stack.push({
          holds: evaluate(condition, conditions),
          inElse: false,
          line: index + 1,
        });
      else if (stack.length === 0)
        throw new Error(`#${kind} without #if at ${where}`);
      else if (kind === "else") stack[stack.length - 1].inElse = true;
      else stack.pop();
      return;
    }

    // Kept only if every enclosing block keeps it.
    const kept = stack.every((frame) => frame.holds !== frame.inElse);
    if (!kept) return;
    // Uncomment when the innermost block that is in its #else applies.
    const inElse = stack.some((frame) => frame.inElse);
    out.push(inElse ? uncomment(line) : line);
  });

  if (stack.length > 0)
    throw new Error(`Unclosed #if at ${file}:${stack[stack.length - 1].line}`);
  return out.join("\n");
}
