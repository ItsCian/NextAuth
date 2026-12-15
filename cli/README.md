# @itscian/create-nextauth-app

Create a [Next.js](https://nextjs.org) 16 app with [Better Auth](https://www.better-auth.com), [Drizzle ORM](https://orm.drizzle.team), PostgreSQL and [shadcn/ui](https://ui.shadcn.com), with only the features you pick.

## Use

You need [Bun](https://bun.sh) 1.3 or later.

```bash
bunx @itscian/create-nextauth-app
```

It asks for:

1. **Project name**, for example `Acme CRM`. The display name (`Acme CRM`) replaces "NextAuth" everywhere: page titles, the authenticator app entry, the passkey prompt. The slug (`acme-crm`) is used for the package, the folder, and the database and container names.
2. **Authentication**: Better Auth with email and password. Without it you get a bare app shell (sidebar dashboard, Drizzle, shadcn) and the questions below are skipped.
3. **Email codes (OTP)**: email verification on signup and password reset by 6-digit code. Without them, signup logs in right away, password reset sends a link, and settings changes the password with the current one.
4. **Passkeys**
5. **Two-factor authentication**
6. **Organizations**
7. **Stripe (basic)**: a Stripe customer for each new user.

Then it writes the project in a new folder, creates `.env` with a fresh `BETTER_AUTH_SECRET` and database password, runs `bun install`, formats the code, generates the first migration and makes a first commit.

### Without questions

```bash
bunx @itscian/create-nextauth-app my-app --yes                       # every feature
bunx @itscian/create-nextauth-app my-app --no-org --no-stripe --yes  # all but these
bunx @itscian/create-nextauth-app my-app --no-auth --yes             # bare app shell
```

| Option | Effect |
| --- | --- |
| `--yes`, `-y` | Answer yes to every question not set by a flag, and don't ask to confirm |
| `--<feature>` / `--no-<feature>` | Turn a feature on or off: `auth`, `otp`, `passkey`, `twofactor`, `org`, `stripe` |
| `--dir <path>` | Where to write the project. Default: a folder named after it in the current directory |
| `--no-install` | Skip `bun install`, formatting and migration |
| `--no-git` | Skip `git init` and the first commit |

## Working on the template

The template is the [repository](https://github.com/ItsCian/NextAuth) this package is published from. Run the CLI from there to use your local version, uncommitted changes included:

```bash
cd cli && bun install    # once
bun cli/index.ts         # from the repository root; projects go next to the repository
```

### Publishing

Releases are published by GitHub Actions (`.github/workflows/release-cli.yml`). On every push to `main` it compares the version in `cli/package.json` with npm; when that version isn't on npm yet, it runs the tests, checks every feature combination, and publishes.

To release a new version:

```bash
cd cli
npm version patch --no-git-tag-version   # or minor / major
cd .. && git commit -am "Release the CLI" && git push
```

Before pushing, you can run the same checks locally: `bun test` and `bun run check` (in `cli/`, after `bun install` at the repository root).

`npm publish` runs `prepack`, which copies the template into `cli/template/` (`scripts/bundle-template.ts`), and `postpack`, which deletes that copy again. Each published version carries the template as it was when it was published.

#### One-time setup

1. Publish the first version by hand, so the package exists on npm: `npm login`, then `npm publish` in `cli/`.
2. On npmjs.com, open the package's **Settings → Trusted publishing** and add a GitHub Actions publisher: owner `ItsCian`, repository `NextAuth`, workflow `release-cli.yml`. GitHub can then publish without a token.

Instead of step 2, an npm access token with publish rights saved as the repository secret `NPM_TOKEN` also works.

## How it works

`lib/scaffold.ts` builds the project in memory, then writes it:

1. **Read** the template's files: from the repository as git sees them (`.gitignore` applies, `cli/` and `drizzle/` are left out), or from the copy bundled in the package.
2. **Remove** the files of every feature that is off (`REMOVALS` in `lib/features.ts`).
3. **Overlay** the files in `overlays/<name>/` whose rule applies (`OVERLAYS`): whole files for cases too different to mark up, such as the OTP-free signup form.
4. **Apply markers** in every text file (below).
5. **Prune** imports nothing uses any more, then source files nothing imports any more. If a remaining file imports a removed one, it stops with the list: a marker or removal rule is missing.
6. **Rename** "NextAuth" and "nextauth" to the project's name, and drop unused optional packages from `package.json`.

### Markers

Feature-specific code in shared files sits between comment markers:

```ts
plugins: [
  // #if passkey
  passkeyClient(),
  // #endif
],
```

```tsx
{/* #if twofactor */}
<TwoFactorCard … />
{/* #endif */}
```

- The `#if` branch is live code here, so this repository stays a working app with every feature on.
- An `#else` branch is written commented out, and is uncommented when the condition is false:

  ```ts
  // #if org
  const visible = SECTIONS.filter(…);
  // #else
  // const visible = SECTIONS;
  // #endif
  ```

- Conditions: a feature name, `!name`, or several separated by spaces (all must hold), such as `#if auth !otp`. `template` is always false, for lines only this repository should have.
- Any comment style works: `//`, `{/* */}`, `/* */`, `<!-- -->` (Markdown), `#` (YAML, `.env`, `.gitignore`).
- Don't mark imports: the formatter would move the markers when it sorts them. Unused imports are removed automatically instead.

### Adding a feature

1. Add it to `Features`, `FEATURE_PROMPTS` and `ALL_FEATURES` in `lib/features.ts`.
2. Put its own files in a feature folder and list them in `REMOVALS`.
3. Mark its code in shared files with `#if <feature>`.
4. Check every combination still builds:

```bash
cd cli && bun test                               # markers and import pruning
bun index.ts check-app --yes --no-<feature> --no-install --no-git --dir /tmp/check-app
```
