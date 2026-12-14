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

// Stripe is optional: the plugin is only added when both keys are set.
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

export const auth = betterAuth({
  appName: "NextAuth",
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
    twoFactor(),
    passkey(),
    admin(),
    organization(),
    lastLoginMethod(),
    multiSession({
      maximumSessions: 5,
    }),
    ...stripePlugins,
    nextCookies(), // keep this LAST
  ],
});
