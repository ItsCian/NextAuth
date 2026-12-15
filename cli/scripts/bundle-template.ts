/**
 * Copies the template into the package before it is packed (`prepack`), and
 * removes the copy afterwards (`postpack`, with `--clean`), so a published
 * version carries the template as it was when it was published.
 *
 *   bun scripts/bundle-template.ts           bundle
 *   bun scripts/bundle-template.ts --clean   remove the bundle
 */
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
  BUNDLED_TEMPLATE_DIR,
  CLI_DIR,
  listRepositoryFiles,
  toBundledPath,
} from "../lib/template";

rmSync(BUNDLED_TEMPLATE_DIR, { recursive: true, force: true });

if (!process.argv.includes("--clean")) {
  const repo = resolve(CLI_DIR, "..");
  const files = listRepositoryFiles(repo);
  for (const path of files) {
    const target = join(BUNDLED_TEMPLATE_DIR, toBundledPath(path));
    mkdirSync(dirname(target), { recursive: true });
    cpSync(join(repo, path), target);
  }
  console.log(`Bundled ${files.length} template files into template/`);
}
