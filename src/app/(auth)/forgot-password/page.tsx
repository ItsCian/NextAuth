"use client";

import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { passwordReset } from "@/lib/password-reset";

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm {...passwordReset} />;
}
