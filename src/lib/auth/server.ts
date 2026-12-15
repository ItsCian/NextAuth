import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { passkey } from "@better-auth/passkey";
import { stripe } from "@better-auth/stripe";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import {
  admin,
  emailOTP,
  lastLoginMethod,
  multiSession,
  organization,
  twoFactor,
} from "better-auth/plugins";
import Stripe from "stripe";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/lib/env";

/** Shown in authenticator apps and in the browser's passkey prompts. */
const APP_NAME = "NextAuth";

/** Stripe billing, added only when both Stripe keys are set. */
const stripePlugins = env.stripe
  ? [
      stripe({
        stripeClient: new Stripe(env.stripe[0], {
          apiVersion: "2026-11-18.endive",
        }),
        stripeWebhookSecret: env.stripe[1],
        createCustomerOnSignUp: true,
      }),
    ]
  : [];

/**
 * The Better Auth server: email and password with email codes, optional
 * Google sign-in, two-factor, passkeys, organizations, admin, several
 * accounts per browser and optional Stripe.
 *
 * Server only. Browser code uses `authClient` from `@/lib/auth/client`.
 */
export const auth = betterAuth({
  appName: APP_NAME,
  baseURL: env.authUrl,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
  },
  emailVerification: {
    autoSignInAfterVerification: true,
  },
  socialProviders: env.google
    ? {
        google: {
          clientId: env.google[0],
          clientSecret: env.google[1],
        },
      }
    : {},
  plugins: [
    emailOTP({
      overrideDefaultEmailVerification: true,
      sendVerificationOnSignUp: true,
      async sendVerificationOTP({ email, otp, type }) {
        // Development only. Replace with your email service before going live.
        console.log(`[OTP] ${type} for ${email}: ${otp}`);
      },
    }),
    // Authenticator app (TOTP) and backup codes only. Email codes are left
    // off on purpose: the password can already be reset by email, so an email
    // second factor would let one inbox unlock the whole account.
    twoFactor(),
    // A passkey only works on the domain it was created for (the rpID).
    // Without it, the plugin would fall back to "localhost" in production.
    passkey({
      rpID: new URL(env.authUrl).hostname,
      rpName: APP_NAME,
    }),
    admin(),
    organization({
      // Inviting someone again replaces their pending invitation.
      cancelPendingInvitationsOnReInvite: true,
      async sendInvitationEmail({ id, email, organization, inviter, role }) {
        // Development only. Replace with your email service before going live.
        const url = new URL(`/accept-invitation/${id}`, env.authUrl);
        console.log(
          `[INVITE] ${inviter.user.name} invited ${email} to ${organization.name} as ${role}: ${url}`,
        );
      },
    }),
    lastLoginMethod(),
    multiSession({
      maximumSessions: 5,
    }),
    ...stripePlugins,
    nextCookies(), // keep this LAST
  ],
});
