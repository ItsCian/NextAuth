"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { OtpVerificationForm } from "@/components/auth/otp-verification-form";
import { authClient } from "@/lib/auth-client";

function VerifyEmail() {
  const router = useRouter();
  const email = useSearchParams().get("email") ?? "";

  return (
    <AuthCard>
      <div className="p-6 md:p-8">
        <OtpVerificationForm
          description={`We sent a 6-digit code to ${email}.`}
          onVerify={async (code) => {
            const { error } = await authClient.emailOtp.verifyEmail({ email, otp: code });
            if (error) throw new Error(error.message ?? "Invalid verification code.");
            router.push("/dashboard");
          }}
          onResend={async () => {
            const { error } = await authClient.emailOtp.sendVerificationOtp({
              email,
              type: "email-verification",
            });
            if (error) throw new Error(error.message ?? "Unable to resend the code.");
          }}
          onBack={() => router.push("/login")}
        />
      </div>
    </AuthCard>
  );
}

export default function VerifyEmailPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10">
      <div className="w-full max-w-sm md:max-w-4xl">
        <Suspense>
          <VerifyEmail />
        </Suspense>
      </div>
    </main>
  );
}
