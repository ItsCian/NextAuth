"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";

import { SignupForm } from "@/features/auth/components/forms/signup-form";
import { useRedirectTarget } from "@/features/auth/hooks/use-redirect-target";
import { authClient } from "@/lib/auth/client";
import { withRedirect } from "@/lib/auth/redirect";

/**
 * Create an account, then confirm the email with a code. Afterwards the user
 * goes to `redirectTo` (the page they were trying to open) or the dashboard.
 */
export default function SignupPage() {
  const router = useRouter();
  const redirectTo = useRedirectTarget();
  // The verify and resend steps need the email used to register.
  const emailRef = useRef("");

  return (
    <SignupForm
      loginHref={withRedirect("/login", redirectTo)}
      onRegister={async ({ firstName, lastName, email, password }) => {
        const { error } = await authClient.signUp.email({
          name: `${firstName} ${lastName}`,
          email,
          password,
        });
        if (error)
          throw new Error(error.message ?? "Unable to create the account.");
        emailRef.current = email;
      }}
      onVerify={async (code) => {
        const { error } = await authClient.emailOtp.verifyEmail({
          email: emailRef.current,
          otp: code,
        });
        if (error)
          throw new Error(error.message ?? "Invalid verification code.");
        router.push(redirectTo);
      }}
      onResend={async () => {
        const { error } = await authClient.emailOtp.sendVerificationOtp({
          email: emailRef.current,
          type: "email-verification",
        });
        if (error)
          throw new Error(error.message ?? "Unable to resend the code.");
      }}
      onSocialLogin={async (provider) => {
        await authClient.signIn.social({
          provider,
          callbackURL: redirectTo,
          errorCallbackURL: withRedirect("/signup", redirectTo),
        });
      }}
    />
  );
}
