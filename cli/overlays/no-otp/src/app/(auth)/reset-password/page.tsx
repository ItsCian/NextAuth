"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { passwordReset } from "@/features/auth/api/password-reset";
import { ResetPasswordForm } from "@/features/auth/components/forms/reset-password-form";

/**
 * Reads the link's `?token=`, or the `?error=` Better Auth adds when the
 * link is invalid or expired.
 */
function ResetPassword() {
  const params = useSearchParams();
  return (
    <ResetPasswordForm
      token={params.get("error") ? null : params.get("token")}
      onResetPassword={passwordReset.onResetPassword}
    />
  );
}

/**
 * Password reset, step two: the page the emailed link opens. The form reads
 * the URL, so it renders inside `<Suspense>`.
 */
export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPassword />
    </Suspense>
  );
}
