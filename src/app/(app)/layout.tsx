import type { CSSProperties } from "react";
import { AppSidebar } from "@/components/app-shell/app-sidebar";
import { SiteHeader } from "@/components/app-shell/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { SettingsDialogProvider } from "@/features/auth/components/account/settings-dialog-provider";
import { AccountChangeWatcher } from "@/features/auth/hooks/use-account-change";

/**
 * Layout for signed-in pages, after shadcn's "dashboard-01" block: an inset
 * sidebar, a top bar, and the page.
 *
 * It always renders `{children}` and does no session check of its own: a
 * redirect here would drop every page below it from instant-navigation
 * validation. Each page calls `requireSession()` inside its own `<Suspense>`.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SettingsDialogProvider>
      {/* Refetches account data when the signed-in user changes */}
      <AccountChangeWatcher />
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 72)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as CSSProperties
        }
      >
        <AppSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          {children}
        </SidebarInset>
      </SidebarProvider>
    </SettingsDialogProvider>
  );
}
