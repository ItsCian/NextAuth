"use client";

import { passwordReset } from "@/features/auth/api/password-reset";
import { ForgotPasswordForm } from "@/features/auth/components/forms/forgot-password-form";

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm {...passwordReset} />;
}
