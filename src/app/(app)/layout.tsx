import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Spinner } from "@/components/ui/spinner";
import { auth } from "@/lib/auth/server";

async function SessionGuard({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  return <>{children}</>;
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-svh items-center justify-center">
          <Spinner />
        </main>
      }
    >
      <SessionGuard>{children}</SessionGuard>
    </Suspense>
  );
}
