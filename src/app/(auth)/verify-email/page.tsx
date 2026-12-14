"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { OtpVerificationForm } from "@/features/auth/components/forms/otp-verification-form";
import { AuthCard } from "@/features/auth/components/parts/auth-card";
import { authClient } from "@/lib/auth/client";

function VerifyEmail() {
  const router = useRouter();
  const email = useSearchParams().get("email") ?? "";

  return (
    <AuthCard>
      <div className="p-6 md:p-8">
        <OtpVerificationForm
          description={`We sent a 6-digit code to ${email}.`}
          onVerify={async (code) => {
            const { error } = await authClient.emailOtp.verifyEmail({
              email,
              otp: code,
            });
            if (error)
              throw new Error(error.message ?? "Invalid verification code.");
            router.push("/dashboard");
          }}
          onResend={async () => {
            const { error } = await authClient.emailOtp.sendVerificationOtp({
              email,
              type: "email-verification",
            });
            if (error)
              throw new Error(error.message ?? "Unable to resend the code.");
          }}
          onBack={() => router.push("/login")}
        />
      </div>
    </AuthCard>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmail />
    </Suspense>
  );
}
