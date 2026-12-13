"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";

import { SignupForm } from "@/components/auth/signup-form";
import { authClient } from "@/lib/auth-client";

export default function SignupPage() {
  const router = useRouter();
  // The verify and resend steps need the email used to register.
  const emailRef = useRef("");

  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10">
      <div className="w-full max-w-sm md:max-w-4xl">
        <SignupForm
          onRegister={async ({ firstName, lastName, email, password }) => {
            const { error } = await authClient.signUp.email({
              name: `${firstName} ${lastName}`,
              email,
              password,
            });
            if (error) throw new Error(error.message ?? "Unable to create the account.");
            emailRef.current = email;
          }}
          onVerify={async (code) => {
            const { error } = await authClient.emailOtp.verifyEmail({
              email: emailRef.current,
              otp: code,
            });
            if (error) throw new Error(error.message ?? "Invalid verification code.");
            router.push("/dashboard");
          }}
          onResend={async () => {
            const { error } = await authClient.emailOtp.sendVerificationOtp({
              email: emailRef.current,
              type: "email-verification",
            });
            if (error) throw new Error(error.message ?? "Unable to resend the code.");
          }}
          onSocialLogin={async (provider) => {
            await authClient.signIn.social({
              provider: provider,
              callbackURL: "/dashboard",
              errorCallbackURL: "/signup",
            });
          }}
        />
      </div>
    </main>
  );
}
