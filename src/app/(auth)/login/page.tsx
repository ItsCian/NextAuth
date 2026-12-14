"use client";

import { useRouter } from "next/navigation";

import { LoginForm } from "@/features/auth/components/forms/login-form";
import { authClient } from "@/lib/auth/client";

export default function LoginPage() {
  const router = useRouter();

  return (
    <LoginForm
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
          router.push(`/verify-email?email=${encodeURIComponent(email)}`);
          return;
        }
        if (error) throw new Error(error.message ?? "Unable to log in.");

        if (data && "twoFactorRedirect" in data) {
          throw new Error("This account uses two-factor authentication.");
        }

        router.push("/dashboard");
      }}
      onSocialLogin={async (provider) => {
        await authClient.signIn.social({
          provider,
          callbackURL: "/dashboard",
          errorCallbackURL: "/login",
        });
      }}
    />
  );
}
