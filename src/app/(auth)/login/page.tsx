"use client";

import { useRouter } from "next/navigation";

import { passkeyLogin } from "@/features/auth/api/passkeys";
import { LoginForm } from "@/features/auth/components/forms/login-form";
import { useRedirectTarget } from "@/features/auth/hooks/use-redirect-target";
import { authClient } from "@/lib/auth/client";
import { withRedirect } from "@/lib/auth/redirect";

/**
 * Log in with any method the project offers. Afterwards the user goes to
 * `redirectTo` (the page they were trying to open) or the dashboard.
 */
export default function LoginPage() {
  const router = useRouter();
  const redirectTo = useRedirectTarget();

  return (
    <LoginForm
      signupHref={withRedirect("/signup", redirectTo)}
      onLogin={async ({ email, password }) => {
        const result = await authClient.signIn.email({ email, password });
        const { error } = result;

        // #if otp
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
        // #endif
        if (error) throw new Error(error.message ?? "Unable to log in.");

        // #if twofactor
        // Password accepted, but the account has 2FA: no session yet, only a
        // short-lived two-factor cookie that the next page uses.
        if (result.data && "twoFactorRedirect" in result.data) {
          router.push(withRedirect("/two-factor", redirectTo));
          return;
        }
        // #endif

        router.push(redirectTo);
      }}
      // #if passkey
      onPasskeyLogin={async (options) => {
        const loggedIn = await passkeyLogin.onPasskeyLogin(options);
        if (loggedIn) router.push(redirectTo);
        return loggedIn;
      }}
      // #endif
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
