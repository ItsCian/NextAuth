"use client";

import { useRouter } from "next/navigation";

import { passkeyLogin } from "@/features/auth/api/passkeys";
import { LoginForm } from "@/features/auth/components/forms/login-form";
import { useRedirectTarget } from "@/features/auth/hooks/use-redirect-target";
import { authClient } from "@/lib/auth/client";
import { withRedirect } from "@/lib/auth/redirect";

/**
 * Log in with email and password, a passkey or Google. Afterwards the user
 * goes to `redirectTo` (e.g. an invitation) or the dashboard.
 */
export default function LoginPage() {
  const router = useRouter();
  const redirectTo = useRedirectTarget();

  return (
    <LoginForm
      signupHref={withRedirect("/signup", redirectTo)}
      onLogin={async ({ email, password }) => {
        const { data, error } = await authClient.signIn.email({
          email,
          password,
        });

        if (error?.code === "EMAIL_NOT_VERIFIED") {
          await authClient.emailOtp.sendVerificationOtp({
            email,
            type: "email-verification",
          });
          router.push(
            withRedirect(
              `/verify-email?email=${encodeURIComponent(email)}`,
              redirectTo,
            ),
          );
          return;
        }
        if (error) throw new Error(error.message ?? "Unable to log in.");

        // Password accepted, but the account has 2FA: no session yet, only a
        // short-lived two-factor cookie that the next page uses.
        if (data && "twoFactorRedirect" in data) {
          router.push(withRedirect("/two-factor", redirectTo));
          return;
        }

        router.push(redirectTo);
      }}
      onPasskeyLogin={async (options) => {
        const loggedIn = await passkeyLogin.onPasskeyLogin(options);
        if (loggedIn) router.push(redirectTo);
        return loggedIn;
      }}
      onSocialLogin={async (provider) => {
        await authClient.signIn.social({
          provider,
          callbackURL: redirectTo,
          errorCallbackURL: withRedirect("/login", redirectTo),
        });
      }}
    />
  );
}
