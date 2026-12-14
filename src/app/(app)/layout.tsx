import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Spinner } from "@/components/ui/spinner";
import { getSession } from "@/lib/auth/session";

async function SessionGuard({ children }: { children: React.ReactNode }) {
  const session = await getSession();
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
