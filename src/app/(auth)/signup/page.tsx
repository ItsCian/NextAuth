"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";

import { SignupForm } from "@/features/auth/components/forms/signup-form";
import { authClient } from "@/lib/auth/client";

export default function SignupPage() {
  const router = useRouter();
  // The verify and resend steps need the email used to register.
  const emailRef = useRef("");

  return (
    <SignupForm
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
        router.push("/dashboard");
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
          callbackURL: "/dashboard",
          errorCallbackURL: "/signup",
        });
      }}
    />
  );
}
