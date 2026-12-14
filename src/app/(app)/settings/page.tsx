"use client";

import { useRouter } from "next/navigation";
import { Spinner } from "@/components/ui/spinner";
import { passwordReset } from "@/features/auth/api/password-reset";
import { ChangePasswordCard } from "@/features/auth/components/account/change-password-card";
import { authClient } from "@/lib/auth/client";

export default function SettingsPage() {
  const router = useRouter();
  const { data: session } = authClient.useSession();

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-muted p-6">
      {session ? (
        <>
          <ChangePasswordCard
            {...passwordReset}
            email={session.user.email}
            onCancel={() => router.push("/dashboard")}
            onDone={() => router.push("/dashboard")}
          />
          <a href="/dashboard" className="text-sm underline underline-offset-4">
            Back to dashboard
          </a>
        </>
      ) : (
        <Spinner />
      )}
    </main>
  );
}
