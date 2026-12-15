import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import {
  type Features,
  markerConditions,
  normalize,
  OPTIONAL_PACKAGES,
  OVERLAYS,
  REMOVALS,
} from "./features";
import { listImports, pruneUnusedImports } from "./imports";
import { applyMarkers } from "./markers";
import type { ProjectName } from "./names";
import {
  listTemplateFiles,
  OVERLAYS_DIR,
  type Template,
  walk,
} from "./template";

/** The template's own name, replaced everywhere by the new project's. */
const TEMPLATE_NAME = { display: "NextAuth", slug: "nextauth" };

/** Extensions of files read as text, for markers and renaming. */
const TEXT =
  /\.(tsx?|mts|jsx?|mjs|cjs|json|jsonc|lock|md|ya?ml|css|example|txt|svg)$|(^|\/)\.gitignore$/;

/** Where unreachable source files are looked for. */
const PRUNABLE = /^src\/.*\.tsx?$/;

/**
 * Files that are used without being imported: routes and the proxy (run by
 * Next.js), the schema (read by drizzle-kit) and the shadcn components
 * (kept as the project's UI kit even when unused).
 */
const ENTRY =
  /^src\/(app\/|proxy\.ts$|db\/schema\/|components\/ui\/)|^[^/]+\.ts$/;

/** A project as file contents keyed by path, before it is written. */
export type FileMap = Map<string, Buffer>;

/** Reads the template into memory. */
function readTemplate(template: Template): FileMap {
  const files: FileMap = new Map();
  for (const { source, path } of listTemplateFiles(template))
    files.set(path, readFileSync(join(template.dir, source)));
  return files;
}

/** Deletes a file, or every file of a folder. */
function remove(files: FileMap, path: string) {
  for (const file of [...files.keys()])
    if (file === path || file.startsWith(`${path}/`)) files.delete(file);
}

/**
 * Resolves an import to a file of the project.
 *
 * @returns The file's path, `null` for a package import, or `undefined`
 *   when it points into the project but no file matches.
 */
function resolveImport(
  files: FileMap,
  from: string,
  source: string,
): string | null | undefined {
  let base: string;
  if (source.startsWith("@/")) base = `src/${source.slice(2)}`;
  else if (source.startsWith("."))
    base = posix.join(posix.dirname(from), source);
  else return null;

  for (const suffix of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"])
    if (files.has(base + suffix)) return base + suffix;
  return undefined;
}

/**
 * Deletes source files nothing reaches any more, such as form parts only a
 * removed feature used.
 *
 * @throws If a remaining file imports one that is gone, which means a
 *   marker or removal rule is missing in the template.
 */
function pruneUnreachable(files: FileMap) {
  const reached = new Set<string>();
  const queue = [...files.keys()].filter((path) => ENTRY.test(path));
  const broken: string[] = [];

  while (queue.length) {
    const path = queue.pop() as string;
    if (reached.has(path)) continue;
    reached.add(path);
    if (!/\.(tsx?|mts)$/.test(path)) continue;

    for (const source of listImports(String(files.get(path)))) {
      const target = resolveImport(files, path, source);
      if (target === undefined) broken.push(`${path} → ${source}`);
      else if (target) queue.push(target);
    }
  }

  if (broken.length)
    throw new Error(
      `These imports point to files the chosen features removed:\n  ${broken.join("\n  ")}`,
    );

  for (const path of [...files.keys()])
    if (PRUNABLE.test(path) && !reached.has(path)) files.delete(path);
}

/** Removes optional packages that no file imports any more. */
function pruneDependencies(files: FileMap, name: ProjectName) {
  const pkg = JSON.parse(String(files.get("package.json")));
  pkg.name = name.slug;

  const imported = new Set<string>();
  for (const [path, content] of files)
    if (/\.(tsx?|mts)$/.test(path) || /^[^/]+\.ts$/.test(path))
      for (const source of listImports(String(content))) imported.add(source);

  for (const dependency of OPTIONAL_PACKAGES) {
    const used = [...imported].some(
      (source) => source === dependency || source.startsWith(`${dependency}/`),
    );
    if (!used) {
      delete pkg.dependencies?.[dependency];
      delete pkg.devDependencies?.[dependency];
    }
  }
  files.set("package.json", Buffer.from(`${JSON.stringify(pkg, null, 2)}\n`));
}

/**
 * Builds a new project from the template, in memory.
 *
 * Steps, in order: read the template; drop the files of features that are
 * off; copy the overlays; apply `#if` markers; drop unused imports, then
 * unreachable files; rename the project; trim `package.json`.
 *
 * @param template - Where the template is (see `locateTemplate`).
 * @param name - The new project's name.
 * @param chosen - The features to keep.
 * @returns The new project's files.
 */
export function buildProject(
  template: Template,
  name: ProjectName,
  chosen: Features,
): FileMap {
  const features = normalize(chosen);
  const conditions = markerConditions(features);
  const files = readTemplate(template);

  for (const rule of REMOVALS)
    if (rule.when(features)) for (const path of rule.paths) remove(files, path);

  for (const overlay of OVERLAYS) {
    if (!overlay.when(features)) continue;
    const dir = join(OVERLAYS_DIR, overlay.dir);
    for (const path of walk(dir))
      files.set(path, readFileSync(join(dir, path)));
  }

  for (const [path, content] of files) {
    if (!TEXT.test(path)) continue;
    let text = applyMarkers(String(content), conditions, path);
    if (/\.tsx?$/.test(path)) text = pruneUnusedImports(text);
    files.set(path, Buffer.from(text));
  }

  pruneUnreachable(files);

  for (const [path, content] of files) {
    if (!TEXT.test(path)) continue;
    const text = String(content)
      .replaceAll(TEMPLATE_NAME.display, name.display)
      .replaceAll(TEMPLATE_NAME.slug, name.slug);
    files.set(path, Buffer.from(text));
  }

  pruneDependencies(files, name);
  // The template keeps this CLI out of its type check; a new project has no CLI.
  const tsconfig = files.get("tsconfig.json");
  if (tsconfig)
    files.set(
      "tsconfig.json",
      Buffer.from(String(tsconfig).replace(', "cli"]', "]")),
    );
  return files;
}

/** Writes the project's files below `targetDir`. */
export function writeProject(targetDir: string, files: FileMap) {
  for (const [path, content] of files) {
    const target = join(targetDir, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
}
