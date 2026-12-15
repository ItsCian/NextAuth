import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

// #if auth
/** Greets the signed-in user. Redirects to `/login` without a session. */
async function Welcome() {
  const { user } = await requireSession();
  const firstName = user.name.split(" ")[0];

  return (
    <p className="text-sm text-muted-foreground">Welcome back, {firstName}.</p>
  );
}
// #endif

/** Placeholder area, to be replaced with real content. */
function Placeholder({ className }: { className?: string }) {
  return (
    <div
      className={cn("rounded-xl border border-dashed bg-muted/50", className)}
    />
  );
}

/**
 * The dashboard, laid out like shadcn's "dashboard-01" block but empty:
 * a row of stat cards, a chart area and a table area, ready to fill in.
 */
export default function DashboardPage() {
  return (
    <div className="@container/main flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6">
      {/* #if auth */}
      <div className="px-4 lg:px-6">
        <Suspense fallback={<Skeleton className="h-5 w-40" />}>
          <Welcome />
        </Suspense>
      </div>
      {/* #endif */}

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        <Placeholder className="h-32" />
        <Placeholder className="h-32" />
        <Placeholder className="h-32" />
        <Placeholder className="h-32" />
      </div>

      {/* Chart */}
      <div className="px-4 lg:px-6">
        <Placeholder className="h-72" />
      </div>

      {/* Table */}
      <div className="flex-1 px-4 lg:px-6">
        <Placeholder className="h-full min-h-72" />
      </div>
    </div>
  );
}
