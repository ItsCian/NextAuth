"use client";

import { Card } from "@/components/ui/card";
import {
  TwoFactorSetupFlow,
  type TwoFactorSetupFlowProps,
} from "@/features/auth/components/forms/two-factor-setup-flow";
import { cn } from "@/lib/utils";

/** Two-factor authentication settings, sized to sit beside the change-password card. */
export function TwoFactorCard({
  className,
  ...props
}: TwoFactorSetupFlowProps & { className?: string }) {
  return (
    <Card className={cn("w-full max-w-md overflow-hidden p-0", className)}>
      <TwoFactorSetupFlow {...props} />
    </Card>
  );
}
