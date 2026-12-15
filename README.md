# NextAuth

<!-- #if auth -->
An authentication starter built with [Next.js](https://nextjs.org) 16, [Better Auth](https://www.better-auth.com), [Drizzle ORM](https://orm.drizzle.team) and PostgreSQL, with a UI based on [shadcn/ui](https://ui.shadcn.com).
<!-- #else -->
<!-- A starter built with [Next.js](https://nextjs.org) 16, [Drizzle ORM](https://orm.drizzle.team) and PostgreSQL, with a UI based on [shadcn/ui](https://ui.shadcn.com). -->
<!-- #endif -->

<!-- #if template -->
## Start a new project from this template

```bash
cd cli && bun install && cd ..   # once
bun cli/index.ts                 # asks for a name and the features you want
```

The CLI copies this project into a new folder next to it, keeps only the features you pick, renames everything to your project's name, writes a `.env` with fresh secrets, installs dependencies, generates the first database migration and makes a first commit. See [cli/README.md](cli/README.md) for its options and how the template is marked up.

<!-- #endif -->
## Features

- Dashboard layout with a collapsible sidebar, after shadcn's "dashboard-01" block
<!-- #if auth -->
- Email and password sign-up and login, with Google sign-in (optional)
<!-- #if otp -->
- Email verification and password reset with 6-digit codes
<!-- #else -->
<!-- - Password reset by email link -->
<!-- #endif -->
- Several accounts on one browser, with an account switcher
- Settings dialog: profile, password and security
<!-- #if passkey -->
- Passkeys: log in with Face ID, Touch ID or a security key
<!-- #endif -->
<!-- #if twofactor -->
- Two-factor authentication with an authenticator app (QR code) and backup codes
<!-- #endif -->
<!-- #if org -->
- Organizations: create, switch, invite members by email, manage roles
<!-- #endif -->
<!-- #if stripe -->
- Stripe customer created on sign-up (optional)
<!-- #endif -->
- Protected routes: signed-out users are sent to the login page
<!-- #endif -->

## Getting started

You need [Bun](https://bun.sh) and [Docker](https://www.docker.com).

```bash
bun install
cp .env.example .env     # then fill in the values (skip if .env exists)
docker compose up -d     # starts PostgreSQL
<!-- #if auth -->
bun run db:generate      # writes the migration (if drizzle/ is empty)
bun run db:migrate       # creates the tables
<!-- #endif -->
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

<!-- #if auth -->
In development, emails are printed in the terminal instead of being sent:
<!-- #if otp -->
- `[OTP]` verification and password reset codes
<!-- #else -->
<!-- - `[RESET]` password reset links -->
<!-- #endif -->
<!-- #if org -->
- `[INVITE]` organization invitation links
<!-- #endif -->

Plug in a real email service in `src/lib/auth/server.ts` before going live.

<!-- #endif -->
## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
<!-- #if auth -->
| `BETTER_AUTH_SECRET` | yes in production | Secret used to sign sessions (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | yes | Public URL of the app |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Google sign-in. Set both or neither |
<!-- #if stripe -->
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | no | Stripe plugin. Set both or neither |
<!-- #endif -->
<!-- #endif -->
| `POSTGRES_*` | for Docker | Used by `docker-compose.yml` |

All variables are validated in one place: `src/lib/env.ts`.

## Scripts

| Command | What it does |
| --- | --- |
| `bun run dev` | Start the dev server |
| `bun run build` / `bun run start` | Production build and server |
| `bun run lint` | Lint and format check (Biome) |
| `bun run format` | Fix formatting and import order |
| `bun run typecheck` | TypeScript check |
| `bun run db:generate` / `db:migrate` / `db:push` / `db:studio` | Drizzle Kit |

## Project structure

```
src/
  app/
    (app)/           dashboard and other signed-in pages
<!-- #if auth -->
    (auth)/          login, signup, password reset and related pages
    (legal)/         terms and privacy placeholders
    api/auth/        Better Auth route handler
<!-- #endif -->
  components/
    app-shell/       sidebar, header and navigation
    ui/              shadcn/ui components (generated, avoid editing by hand)
<!-- #if auth -->
  features/
    auth/            forms, settings cards and client-side API helpers
<!-- #if org -->
    organizations/   switcher, members and invitations
<!-- #endif -->
  lib/
    auth/            server.ts (Better Auth config), client.ts, session.ts
<!-- #else -->
<!--   lib/ -->
<!-- #endif -->
    env.ts           environment variable validation
  db/                Drizzle client and schema (one file per table)
<!-- #if auth -->
  proxy.ts           sends signed-out users away from protected routes
<!-- #endif -->
```
