"use client";

import { Card } from "@/components/ui/card";
import { passwordReset } from "@/features/auth/api/password-reset";
import { PasswordResetFlow } from "@/features/auth/components/forms/password-reset-flow";
import { cn } from "@/lib/utils";

interface ChangePasswordCardProps {
  /** The signed-in user's email, where the code is sent. */
  email: string;
  className?: string;
}

/**
 * Changes the signed-in user's password with a code sent to their email,
 * reusing the password reset flow inside a card.
 */
export function ChangePasswordCard({
  email,
  className,
}: ChangePasswordCardProps) {
  return (
    <Card className={cn("w-full max-w-md overflow-hidden p-0", className)}>
      <PasswordResetFlow {...passwordReset} email={email} onDone={() => {}} />
    </Card>
  );
}
