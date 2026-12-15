"use client";

import { useRouter } from "next/navigation";

import { SignupForm } from "@/features/auth/components/forms/signup-form";
import { useRedirectTarget } from "@/features/auth/hooks/use-redirect-target";
import { authClient } from "@/lib/auth/client";
import { withRedirect } from "@/lib/auth/redirect";

/**
 * Create an account. The user is logged in right away and goes to
 * `redirectTo` (e.g. an invitation) or the dashboard.
 */
export default function SignupPage() {
  const router = useRouter();
  const redirectTo = useRedirectTarget();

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
        router.push(redirectTo);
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
