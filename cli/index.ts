#!/usr/bin/env bun
/**
 * create-nextauth-app: makes a new project from this template, with only the
 * features you pick.
 *
 *   bunx @itscian/create-nextauth-app                 ask everything
 *   bunx @itscian/create-nextauth-app my-app --yes    every feature, no questions
 *   bunx @itscian/create-nextauth-app my-app --no-org --no-stripe --yes
 *
 * Options: --yes, --dir <path>, --no-install, --no-git, and --<feature> or
 * --no-<feature> for auth, otp, passkey, twofactor, org, stripe.
 */
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import * as p from "@clack/prompts";
import {
  ALL_FEATURES,
  FEATURE_PROMPTS,
  type Feature,
  type Features,
  normalize,
} from "./lib/features";
import {
  type ProjectName,
  toProjectName,
  validateProjectName,
} from "./lib/names";
import { buildProject, writeProject } from "./lib/scaffold";
import { locateTemplate } from "./lib/template";

/** The template every project is made from: this repository, or the copy in the package. */
const TEMPLATE = locateTemplate();

/** Reads the command line. Feature flags come in pairs: --org / --no-org. */
function readArgs() {
  const featureFlags = Object.fromEntries(
    FEATURE_PROMPTS.flatMap(({ key }) => [
      [key, { type: "boolean" as const }],
      [`no-${key}`, { type: "boolean" as const }],
    ]),
  );
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      yes: { type: "boolean", short: "y" },
      dir: { type: "string" },
      "no-install": { type: "boolean" },
      "no-git": { type: "boolean" },
      help: { type: "boolean", short: "h" },
      ...featureFlags,
    },
  });

  const flags: Partial<Features> = {};
  const set = values as Record<string, unknown>;
  for (const { key } of FEATURE_PROMPTS) {
    if (set[key]) flags[key] = true;
    if (set[`no-${key}`]) flags[key] = false;
  }
  return {
    name: positionals[0],
    yes: !!values.yes,
    dir: values.dir as string | undefined,
    install: !values["no-install"],
    git: !values["no-git"],
    help: !!values.help,
    flags,
  };
}

/** Stops cleanly when the user presses Ctrl+C or Esc in a prompt. */
function orExit<T>(value: T | symbol): T {
  if (p.isCancel(value)) {
    p.cancel("Cancelled. Nothing was created.");
    process.exit(0);
  }
  return value as T;
}

/**
 * Where the project goes: `--dir`, or a folder named after it in the
 * current directory. Never inside this template.
 */
function targetFor(name: ProjectName, dir?: string) {
  if (dir) return resolve(dir);
  const here = resolve(process.cwd(), name.slug);
  const insideTemplate = !relative(TEMPLATE.dir, here).startsWith("..");
  return insideTemplate ? resolve(TEMPLATE.dir, "..", name.slug) : here;
}

/** Greys out text in the terminal. */
const dim = (text: string) => `\x1b[2m${text}\x1b[22m`;

/** Asks each feature question, skipping those answered by flags. */
async function askFeatures(flags: Partial<Features>, yes: boolean) {
  const features = { ...ALL_FEATURES };
  for (const { key, question, hint } of FEATURE_PROMPTS) {
    // Every feature after auth needs it, so stop asking once it is off.
    if (key !== "auth" && !features.auth) break;
    features[key] =
      flags[key] ??
      (yes ||
        orExit<boolean>(
          await p.confirm({
            message: `${question}\n${dim(hint)}`,
            initialValue: true,
          }),
        ));
  }
  return normalize(features);
}

/** Runs a command in the new project, showing a spinner while it works. */
function run(cwd: string, label: string, command: string, args: string[]) {
  const spinner = p.spinner();
  spinner.start(label);
  try {
    execFileSync(command, args, { cwd, stdio: "pipe" });
    spinner.stop(label);
    return true;
  } catch (error) {
    spinner.error(`${label} failed`);
    const output = (error as { stderr?: Buffer }).stderr?.toString().trim();
    if (output) p.log.warn(output.split("\n").slice(-8).join("\n"));
    return false;
  }
}

/**
 * Writes `.env` from `.env.example`, with a fresh auth secret and database
 * password, so the project runs without editing anything.
 */
function writeEnv(target: string) {
  const example = join(target, ".env.example");
  if (!existsSync(example)) return;
  const password = randomBytes(12).toString("hex");
  const env = readFileSync(example, "utf8")
    .replaceAll("change-me", password)
    .replace(
      /^BETTER_AUTH_SECRET=$/m,
      `BETTER_AUTH_SECRET=${randomBytes(32).toString("base64")}`,
    );
  writeFileSync(join(target, ".env"), env);
}

/** Names of the features that are on, for the summary. */
function describe(features: Features) {
  const on = FEATURE_PROMPTS.filter(({ key }) => features[key as Feature]).map(
    ({ key }) => key,
  );
  return on.length ? on.join(", ") : "none (bare app shell)";
}

async function main() {
  const args = readArgs();
  if (args.help) {
    console.log(
      readFileSync(import.meta.path, "utf8")
        .split("*/")[0]
        .replace(/^#!.*\n\/\*\*\n/, "")
        .replace(/^ \* ?/gm, ""),
    );
    return;
  }

  p.intro("create-nextauth-app");

  const typed =
    args.name ??
    orExit<string>(
      await p.text({
        message: "Project name?",
        placeholder: "my-app",
        validate: (value) => validateProjectName(value ?? ""),
      }),
    );
  const problem = validateProjectName(typed);
  if (problem) {
    p.cancel(problem);
    process.exit(1);
  }
  const name = toProjectName(typed);
  const features = await askFeatures(args.flags, args.yes);
  const target = targetFor(name, args.dir);

  if (existsSync(target) && readdirSync(target).length > 0) {
    p.cancel(`${target} already exists and is not empty.`);
    process.exit(1);
  }

  p.note(
    [
      `Name      ${name.display} (${name.slug})`,
      `Features  ${describe(features)}`,
      `Folder    ${target}`,
    ].join("\n"),
    "Creating",
  );
  if (!args.yes && !orExit<boolean>(await p.confirm({ message: "Go ahead?" })))
    return p.cancel("Cancelled. Nothing was created.");

  const files = buildProject(TEMPLATE, name, features);
  writeProject(target, files);
  writeEnv(target);
  p.log.success(`Wrote ${files.size} files`);

  if (args.install) {
    const installed = run(target, "Installing dependencies", "bun", [
      "install",
    ]);
    if (installed) {
      // --unsafe also applies the clean-ups cutting code can call for, such
      // as a fragment left with a single child.
      run(target, "Formatting", "bunx", [
        "biome",
        "check",
        "--write",
        "--unsafe",
      ]);
      if (features.auth)
        run(target, "Generating the database migration", "bun", [
          "run",
          "db:generate",
        ]);
    }
  }

  if (args.git) {
    run(target, "Creating a git repository", "git", ["init", "--quiet"]);
    if (run(target, "Staging files", "git", ["add", "--all"]))
      run(target, "Committing", "git", [
        "-c",
        "commit.gpgsign=false",
        "commit",
        "--quiet",
        "-m",
        "Initial commit from create-nextauth-app",
      ]);
  }

  const cd = relative(process.cwd(), target) || ".";
  const steps = [
    `cd ${cd.includes(" ") || cd.includes(sep) ? `"${cd}"` : cd}`,
    ...(args.install ? [] : ["bun install"]),
    "docker compose up -d",
    ...(features.auth
      ? [
          `bun run db:${args.install ? "migrate" : "generate && bun run db:migrate"}`,
        ]
      : []),
    "bun run dev",
  ];
  p.outro(`Done. Next:\n\n  ${steps.join("\n  ")}`);
}

main().catch((error) => {
  p.cancel(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
