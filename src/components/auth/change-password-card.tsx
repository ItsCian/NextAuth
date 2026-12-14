"use client";

import {
  PasswordResetFlow,
  type PasswordResetFlowProps,
} from "@/components/auth/password-reset-flow";
import { Card } from "@/components/ui/card";

export function ChangePasswordCard(
  props: PasswordResetFlowProps & { email: string },
) {
  return (
    <Card className="w-full max-w-md overflow-hidden p-0">
      <PasswordResetFlow {...props} />
    </Card>
  );
}
