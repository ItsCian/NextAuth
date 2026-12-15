import { Skeleton } from "@/components/ui/skeleton";

/**
 * Loading placeholder for a large sidebar item (team switcher, user menu):
 * an icon tile and two lines of text, at the item's final size.
 *
 * Used instead of shadcn's `SidebarMenuSkeleton`, whose random width
 * (`Math.random()`) makes Next.js fail to prerender the page.
 */
export function SidebarProfileSkeleton() {
  return (
    <div className="flex h-12 items-center gap-2 p-2" aria-hidden="true">
      <Skeleton className="size-8 shrink-0 rounded-lg" />
      <div className="grid flex-1 gap-1.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-32" />
      </div>
    </div>
  );
}
