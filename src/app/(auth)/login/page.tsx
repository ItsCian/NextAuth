"use client";

import { useRouter } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();

  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10">
      <div className="w-full max-w-sm md:max-w-4xl">
        <LoginForm
          onLogin={async ({ email, password }) => {
            const { data, error } = await authClient.signIn.email({ email, password });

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
      </div>
    </main>
  );
}
