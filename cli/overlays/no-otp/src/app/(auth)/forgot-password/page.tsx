"use client";

import { passwordReset } from "@/features/auth/api/password-reset";
import { ForgotPasswordForm } from "@/features/auth/components/forms/forgot-password-form";

/** Password reset, step one: email a reset link. */
export default function ForgotPasswordPage() {
  return <ForgotPasswordForm onRequestLink={passwordReset.onRequestLink} />;
}
