"use client";

import type { ComponentProps } from "react";
import {
  PasswordResetFlow,
  type PasswordResetFlowProps,
} from "@/features/auth/components/forms/password-reset-flow";
import { AuthCard } from "@/features/auth/components/parts/auth-card";

type ForgotPasswordFormProps = Omit<ComponentProps<"div">, "children"> &
  Pick<
    PasswordResetFlowProps,
    "onRequestCode" | "onVerifyCode" | "onResetPassword"
  >;

/** The public "forgot password" screen: the shared reset flow inside an auth card. */
export function ForgotPasswordForm({
  onRequestCode,
  onVerifyCode,
  onResetPassword,
  ...props
}: ForgotPasswordFormProps) {
  return (
    <AuthCard {...props}>
      <PasswordResetFlow
        onRequestCode={onRequestCode}
        onVerifyCode={onVerifyCode}
        onResetPassword={onResetPassword}
      />
    </AuthCard>
  );
}
