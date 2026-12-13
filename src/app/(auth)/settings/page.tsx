"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { ChangePasswordCard } from "@/components/auth/change-password-card";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";
import { passwordReset } from "@/lib/password-reset";

export default function SettingsPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) router.replace("/login");
  }, [isPending, session, router]);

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
