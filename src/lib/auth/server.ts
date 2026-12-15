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

// #if stripe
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
// #endif

/**
 * The Better Auth server: email and password, optional Google sign-in,
 * and the plugins listed below.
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
    // #if otp
    requireEmailVerification: true,
    // #else
    // async sendResetPassword({ user, url }) {
    //   // Development only. Replace with your email service before going live.
    //   console.log(`[RESET] Password reset link for ${user.email}: ${url}`);
    // },
    // #endif
    revokeSessionsOnPasswordReset: true,
  },
  // #if otp
  emailVerification: {
    autoSignInAfterVerification: true,
  },
  // #endif
  socialProviders: env.google
    ? {
        google: {
          clientId: env.google[0],
          clientSecret: env.google[1],
        },
      }
    : {},
  plugins: [
    // #if otp
    emailOTP({
      overrideDefaultEmailVerification: true,
      sendVerificationOnSignUp: true,
      async sendVerificationOTP({ email, otp, type }) {
        // Development only. Replace with your email service before going live.
        console.log(`[OTP] ${type} for ${email}: ${otp}`);
      },
    }),
    // #endif
    // #if twofactor
    // Authenticator app (TOTP) and backup codes only. Email codes are left
    // off on purpose: the password can already be reset by email, so an email
    // second factor would let one inbox unlock the whole account.
    twoFactor(),
    // #endif
    // #if passkey
    // A passkey only works on the domain it was created for (the rpID).
    // Without it, the plugin would fall back to "localhost" in production.
    passkey({
      rpID: new URL(env.authUrl).hostname,
      rpName: APP_NAME,
    }),
    // #endif
    admin(),
    // #if org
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
    // #endif
    lastLoginMethod(),
    multiSession({
      maximumSessions: 5,
    }),
    // #if stripe
    ...stripePlugins,
    // #endif
    nextCookies(), // keep this LAST
  ],
});
