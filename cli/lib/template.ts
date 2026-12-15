import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";

/** This CLI's folder (`cli/` in the repository, the package when installed). */
export const CLI_DIR = resolve(import.meta.dir, "..");

/** Files copied over the template for some feature choices. */
export const OVERLAYS_DIR = join(CLI_DIR, "overlays");

/** Where the published package keeps its copy of the template. */
export const BUNDLED_TEMPLATE_DIR = join(CLI_DIR, "template");

/** Template paths that never go into a new project. */
const EXCLUDED = [
  "cli/", // this CLI
  "drizzle/", // migrations of this database; new projects generate their own
  ".github/workflows/release-cli.yml", // publishes this CLI
];

/**
 * npm drops every `.gitignore` from a published package, so the bundled
 * template stores them under this name and they are renamed back on read.
 */
const GITIGNORE_ALIAS = "gitignore";

/** The template a project is made from. */
export interface Template {
  /** Its root folder. */
  dir: string;
  /** `true` for the copy inside the installed package, `false` for the repository. */
  bundled: boolean;
}

/**
 * Finds the template. Run from the repository, it is the repository itself
 * (uncommitted changes included). Installed from npm, it is the copy that
 * was bundled when the package was published.
 *
 * @throws If neither exists.
 */
export function locateTemplate(): Template {
  const repo = resolve(CLI_DIR, "..");
  if (existsSync(join(repo, ".git")) && existsSync(join(repo, "src")))
    return { dir: repo, bundled: false };
  if (existsSync(BUNDLED_TEMPLATE_DIR))
    return { dir: BUNDLED_TEMPLATE_DIR, bundled: true };
  throw new Error(
    "Template not found: run the CLI from its repository, or reinstall the package.",
  );
}

/** Every file below a folder, as `/`-separated paths relative to it. */
export function walk(dir: string, base = dir): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory()
      ? walk(path, base)
      : [relative(base, path).split("\\").join("/")];
  });
}

/**
 * The repository's template files, as git sees them: tracked and untracked
 * files, without what `.gitignore` excludes, without the CLI itself.
 *
 * @throws If the repository can't be read with git.
 */
export function listRepositoryFiles(repo: string): string[] {
  let output: string;
  try {
    output = execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
      { cwd: repo, encoding: "utf8" },
    );
  } catch {
    throw new Error(
      "The template must be a git repository: its .gitignore decides which files are copied.",
    );
  }
  return (
    output
      .split("\0")
      .filter(Boolean)
      .filter((path) => !EXCLUDED.some((prefix) => path.startsWith(prefix)))
      // Listed by git but deleted on disk: not part of the template any more.
      .filter((path) => existsSync(join(repo, path)))
  );
}

/** A template path as stored in the bundle (`.gitignore` → `gitignore`). */
export function toBundledPath(path: string): string {
  return path.replace(/(^|\/)\.gitignore$/, `$1${GITIGNORE_ALIAS}`);
}

/** A bundled path back as the project should have it. */
export function fromBundledPath(path: string): string {
  return path.replace(new RegExp(`(^|/)${GITIGNORE_ALIAS}$`), "$1.gitignore");
}

/**
 * Lists the template's files.
 *
 * @returns Pairs of the path to read (relative to `template.dir`) and the
 *   path the file gets in the new project.
 */
export function listTemplateFiles(
  template: Template,
): { source: string; path: string }[] {
  if (!template.bundled)
    return listRepositoryFiles(template.dir).map((path) => ({
      source: path,
      path,
    }));
  return walk(template.dir).map((source) => ({
    source,
    path: fromBundledPath(source),
  }));
}
