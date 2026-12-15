"use client";

import { Card } from "@/components/ui/card";
import {
  PasswordResetFlow,
  type PasswordResetFlowProps,
} from "@/features/auth/components/forms/password-reset-flow";

import { cn } from "@/lib/utils";

/** The password reset flow for a signed-in user, inside a card. */
export function ChangePasswordCard({
  className,
  ...props
}: PasswordResetFlowProps & { email: string; className?: string }) {
  return (
    <Card className={cn("w-full max-w-md overflow-hidden p-0", className)}>
      <PasswordResetFlow {...props} />
    </Card>
  );
}
