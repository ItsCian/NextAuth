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

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

if (!stripeSecretKey) {
  throw new Error("STRIPE_SECRET_KEY is missing");
}

if (!stripeWebhookSecret) {
  throw new Error("STRIPE_WEBHOOK_SECRET is missing");
}

const stripeClient = new Stripe(stripeSecretKey, {
  apiVersion: "2026-11-18.endive",
});

export const auth = betterAuth({
  appName: "NextJS Template",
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
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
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
    stripe({
      stripeClient,
      stripeWebhookSecret: stripeWebhookSecret,
      createCustomerOnSignUp: true,
    }),
    nextCookies(), // keep this LAST
  ],
});
