"use client";

import type { ComponentProps } from "react";
import { AppBrand } from "@/components/app-shell/app-brand";
import { NavMain } from "@/components/app-shell/nav-main";
import { mainNav } from "@/components/app-shell/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { NavUser } from "@/features/auth/components/account/nav-user";

/**
 * The app's sidebar, after shadcn's "dashboard-01" block: the app's name on
 * top, the page links, and the user's menu at the bottom when there is one.
 * It slides away fully when collapsed.
 */
export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <AppBrand />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={mainNav} />
      </SidebarContent>
      {/* #if auth */}
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      {/* #endif */}
    </Sidebar>
  );
}
