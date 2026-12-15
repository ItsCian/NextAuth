/**
 * Generates a project for several feature combinations and checks each one
 * with TypeScript and Biome, so a template change that breaks some
 * combination is caught before it is published.
 *
 * Needs the template's dependencies (`bun install` at the repository root):
 * the generated projects borrow its `node_modules` instead of installing.
 *
 *   bun scripts/check-combinations.ts
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ALL_FEATURES, type Features } from "../lib/features";
import { buildProject, writeProject } from "../lib/scaffold";
import { locateTemplate } from "../lib/template";

/** Each case turns these features off; the rest stay on. */
const CASES: Record<string, Partial<Features>> = {
  "all features": {},
  "no auth": { auth: false },
  "auth only": {
    otp: false,
    passkey: false,
    twofactor: false,
    org: false,
    stripe: false,
  },
  "no email codes": { otp: false },
  "no passkeys": { passkey: false },
  "no two-factor": { twofactor: false },
  "no organizations": { org: false },
  "no stripe": { stripe: false },
  "no email codes or two-factor": { otp: false, twofactor: false },
};

const template = locateTemplate();
const root = mkdtempSync(join(tmpdir(), "create-nextauth-app-"));
const bin = (tool: string) => join(template.dir, "node_modules", ".bin", tool);
const failures: string[] = [];

/** Runs a tool in a project; returns its output if it fails. */
function check(cwd: string, tool: string, args: string[]) {
  try {
    execFileSync(bin(tool), args, { cwd, stdio: "pipe" });
    return null;
  } catch (error) {
    const { stdout, stderr } = error as { stdout?: Buffer; stderr?: Buffer };
    return `${stdout ?? ""}${stderr ?? ""}`.trim();
  }
}

try {
  for (const [label, off] of Object.entries(CASES)) {
    const dir = join(root, label.replaceAll(" ", "-"));
    const name = { display: "Check App", slug: "check-app" };
    writeProject(
      dir,
      buildProject(template, name, { ...ALL_FEATURES, ...off }),
    );
    symlinkSync(join(template.dir, "node_modules"), join(dir, "node_modules"));

    // Same clean-up the CLI runs after installing.
    check(dir, "biome", ["check", "--write", "--unsafe"]);
    const problem =
      check(dir, "next", ["typegen"]) ??
      check(dir, "tsc", ["--noEmit"]) ??
      check(dir, "biome", ["check"]);

    console.log(`${problem ? "✗" : "✓"} ${label}`);
    if (problem) failures.push(`${label}:\n${problem}`);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}

if (failures.length) {
  console.error(`\n${failures.join("\n\n")}`);
  process.exit(1);
}
