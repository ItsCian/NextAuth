import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AccountSwitcher } from "@/components/auth/account-switcher";
import { AddAccountButton } from "@/components/auth/add-another-button";
import { LogoutButton } from "@/components/auth/logout-button";
import { SettingsButton } from "@/components/auth/settings-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { auth } from "@/lib/auth";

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
