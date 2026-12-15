# NextAuth

An authentication starter built with [Next.js](https://nextjs.org) 16, [Better Auth](https://www.better-auth.com), [Drizzle ORM](https://orm.drizzle.team) and PostgreSQL, with a UI based on [shadcn/ui](https://ui.shadcn.com).

## Features

- Email and password sign-up with 6-digit email verification codes
- Forgot password and change password flows
- Google sign-in (optional)
- Multiple accounts on one device, with an account switcher
- Protected routes (`/dashboard`, `/settings`)
- Optional Stripe customer creation on sign-up
- Better Auth plugins already installed on the server and client: two-factor, passkey, admin, organization

## Getting started

You need [Bun](https://bun.sh) and [Docker](https://www.docker.com).

```bash
bun install
cp .env.example .env     # then fill in the values
docker compose up -d     # starts PostgreSQL
bun run db:push          # creates the tables
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

In development, verification codes are printed in the terminal (`[OTP] ...`). Replace that with a real email service in `src/lib/auth/server.ts` before going live.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | yes in production | Secret used to sign sessions (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | yes | Public URL of the app. Passkeys only work on this URL's domain |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Google sign-in. Set both or neither |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | no | Stripe plugin. Set both or neither |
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
    (auth)/        login, signup, forgot-password, verify-email (shared layout)
    (app)/         dashboard, settings (requires a session)
    (legal)/       terms and privacy placeholders
    api/auth/      Better Auth route handler
  components/ui/   shadcn/ui components (generated, avoid editing by hand)
  features/auth/
    components/
      forms/       login, signup, password reset, OTP verification
      parts/       shared pieces: card, inputs, password strength, step slider
      account/     account switcher, logout, settings and add-account buttons
    api/           client-side helpers (password reset)
  lib/
    auth/          server.ts (Better Auth config), client.ts, session.ts
    env.ts         environment variable validation
  db/              Drizzle client and schema (one file per table)
  proxy.ts         redirects signed-out users away from protected routes
```
