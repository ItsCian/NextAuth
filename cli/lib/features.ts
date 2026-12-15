/**
 * The features a new project can have, and what turning each one off means
 * for the template: files to drop and overlay folders to copy over.
 * Code inside shared files is handled by `#if` markers (see `markers.ts`).
 */

/** Which features are on. */
export interface Features {
  /** Better Auth: email and password login, sessions, accounts. */
  auth: boolean;
  /** Email codes: verify the email on signup, reset the password by code. */
  otp: boolean;
  /** Log in with a passkey (WebAuthn). */
  passkey: boolean;
  /** Two-factor authentication with an authenticator app. */
  twofactor: boolean;
  /** Organizations (teams) with members, roles and invitations. */
  org: boolean;
  /** Stripe customer created on signup. */
  stripe: boolean;
}

/** Name of a feature, such as `"passkey"`. */
export type Feature = keyof Features;

/** The questions, in the order they are asked. Every one needs `auth`. */
export const FEATURE_PROMPTS: {
  key: Feature;
  question: string;
  hint: string;
}[] = [
  {
    key: "auth",
    question: "Add authentication?",
    hint: "Better Auth: email + password, sessions, several accounts per browser",
  },
  {
    key: "otp",
    question: "Verify emails with a 6-digit code?",
    hint: "Off: no email verification, password reset by link instead",
  },
  {
    key: "passkey",
    question: "Add passkeys?",
    hint: "Log in with Face ID, Touch ID or a security key",
  },
  {
    key: "twofactor",
    question: "Add two-factor authentication?",
    hint: "Authenticator app codes and backup codes",
  },
  {
    key: "org",
    question: "Add organizations?",
    hint: "Teams with members, roles and email invitations",
  },
  {
    key: "stripe",
    question: "Add Stripe (basic)?",
    hint: "Creates a Stripe customer for each new user",
  },
];

/** Every feature on: what this template itself is. */
export const ALL_FEATURES: Features = {
  auth: true,
  otp: true,
  passkey: true,
  twofactor: true,
  org: true,
  stripe: true,
};

/** Without auth there is no user, so every other feature goes too. */
export function normalize(features: Features): Features {
  if (features.auth) return features;
  return {
    auth: false,
    otp: false,
    passkey: false,
    twofactor: false,
    org: false,
    stripe: false,
  };
}

/**
 * The values `#if` markers can test. `template` is only true in this repo,
 * for lines (such as how to use the CLI) that new projects should not get.
 */
export function markerConditions(features: Features): Record<string, boolean> {
  return { ...features, template: false };
}

/**
 * Paths (files or folders) dropped from the project when a rule applies.
 * Shared code that a dropped file leaves unused is removed afterwards by
 * the reachability pass, so only the feature's own files are listed here.
 */
export const REMOVALS: { when: (f: Features) => boolean; paths: string[] }[] = [
  {
    when: (f) => !f.auth,
    paths: [
      "src/features",
      "src/lib/auth",
      "src/app/(auth)",
      "src/app/(legal)",
      "src/app/api/auth",
      "src/proxy.ts",
      "src/db/schema/tables",
      "src/db/schema/relations.ts",
      "public/placeholder.svg",
    ],
  },
  {
    when: (f) => f.auth && !f.otp,
    paths: [
      "src/app/(auth)/verify-email",
      "src/features/auth/components/forms/password-reset-flow.tsx",
    ],
  },
  {
    when: (f) => !f.passkey,
    paths: [
      "src/features/auth/api/passkeys.ts",
      "src/features/auth/components/account/passkeys-card.tsx",
      "src/db/schema/tables/passkey.ts",
    ],
  },
  {
    when: (f) => !f.twofactor,
    paths: [
      "src/app/(auth)/two-factor",
      "src/features/auth/api/two-factor.ts",
      "src/features/auth/components/forms/two-factor-form.tsx",
      "src/features/auth/components/forms/two-factor-setup-flow.tsx",
      "src/features/auth/components/account/two-factor-card.tsx",
      "src/db/schema/tables/two-factor.ts",
    ],
  },
  {
    when: (f) => !f.org,
    paths: [
      "src/features/organizations",
      "src/app/(auth)/accept-invitation",
      "src/db/schema/tables/organization.ts",
      "src/db/schema/tables/member.ts",
      "src/db/schema/tables/invitation.ts",
    ],
  },
  {
    // The code input is only used by email codes and two-factor.
    when: (f) => !f.otp && !f.twofactor,
    paths: ["src/components/ui/input-otp.tsx"],
  },
];

/**
 * Folders in `cli/overlays` whose files are copied over the template (after
 * the removals) when their rule applies, for files that differ too much to
 * mark up. Overlay files can use markers too.
 */
export const OVERLAYS: { dir: string; when: (f: Features) => boolean }[] = [
  { dir: "no-org", when: (f) => !f.org },
  { dir: "no-otp", when: (f) => f.auth && !f.otp },
  { dir: "no-auth", when: (f) => !f.auth },
];

/**
 * Packages only some features need. Each is removed from `package.json`
 * when no file of the new project imports it any more.
 */
export const OPTIONAL_PACKAGES = [
  "better-auth",
  "@better-auth/drizzle-adapter",
  "@better-auth/passkey",
  "@better-auth/stripe",
  "stripe",
  "input-otp",
  "qrcode.react",
];
