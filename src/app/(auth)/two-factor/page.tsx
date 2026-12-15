"use client";

import { useRouter } from "next/navigation";
import { twoFactorChallenge } from "@/features/auth/api/two-factor";
import { TwoFactorForm } from "@/features/auth/components/forms/two-factor-form";
import { useRedirectTarget } from "@/features/auth/hooks/use-redirect-target";

/**
 * Second step of logging in. The login page sends users here when their
 * password was right and their account has two-factor authentication on.
 */
export default function TwoFactorPage() {
  const router = useRouter();
  const redirectTo = useRedirectTarget();

  return (
    <TwoFactorForm
      onVerifyCode={async (code, trustDevice) => {
        await twoFactorChallenge.onVerifyCode(code, trustDevice);
        router.push(redirectTo);
      }}
      onVerifyBackupCode={async (code, trustDevice) => {
        await twoFactorChallenge.onVerifyBackupCode(code, trustDevice);
        router.push(redirectTo);
      }}
    />
  );
}
