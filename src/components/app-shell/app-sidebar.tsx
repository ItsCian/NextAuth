"use client";

import type { ComponentProps } from "react";
import { NavMain } from "@/components/app-shell/nav-main";
import { mainNav } from "@/components/app-shell/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from "@/components/ui/sidebar";
import { NavUser } from "@/features/auth/components/account/nav-user";
import { OrganizationSwitcher } from "@/features/organizations/components/organization-switcher";

/**
 * The app's sidebar, after shadcn's "dashboard-01" block: organization switcher on
 * top, page links, secondary actions pushed to the bottom, and the user's
 * menu in the footer. It slides away fully when collapsed.
 */
export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <OrganizationSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={mainNav} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
