"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  useEffect(() => {
    if (!isPending && !session) router.replace("/login");
  }, [isPending, session, router]);

  if (isPending || !session) {
    return (
      <main className="flex min-h-svh items-center justify-center">
        <Spinner />
      </main>
    );
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Dashboard</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="text-sm">
            <p className="font-medium">{session.user.name}</p>
            <p className="text-muted-foreground">{session.user.email}</p>
          </div>
          <Button onClick={() => router.push("/settings")}>Settings</Button>
          <Button
            variant="outline"
            onClick={async () => {
              await authClient.signOut();
              router.replace("/login");
            }}
          >
            Log out
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
