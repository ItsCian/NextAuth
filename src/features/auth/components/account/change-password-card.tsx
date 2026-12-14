"use client";

import { Card } from "@/components/ui/card";
import {
  PasswordResetFlow,
  type PasswordResetFlowProps,
} from "@/features/auth/components/forms/password-reset-flow";

export function ChangePasswordCard(
  props: PasswordResetFlowProps & { email: string },
) {
  return (
    <Card className="w-full max-w-md overflow-hidden p-0">
      <PasswordResetFlow {...props} />
    </Card>
  );
}
