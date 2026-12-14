import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { AccountSwitcher } from "@/features/auth/components/account/account-switcher";
import { AddAccountButton } from "@/features/auth/components/account/add-account-button";
import { LogoutButton } from "@/features/auth/components/account/logout-button";
import { SettingsButton } from "@/features/auth/components/account/settings-button";
import { auth } from "@/lib/auth/server";

async function UserInfo() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  return (
    <div className="text-sm">
      <p className="font-medium">{session.user.name}</p>
      <p className="text-muted-foreground">{session.user.email}</p>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Dashboard</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Suspense fallback={<Spinner />}>
            <UserInfo />
          </Suspense>
          <SettingsButton />
          <AccountSwitcher />
          <AddAccountButton />
          <LogoutButton />
        </CardContent>
      </Card>
    </main>
  );
}
