"use client";

import { EllipsisVertical, LogOut, Settings, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SidebarProfileSkeleton } from "@/components/app-shell/sidebar-profile-skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  type DeviceAccount,
  listDeviceAccounts,
  logOut,
  switchAccount,
} from "@/features/auth/api/account";
import { useSettingsDialog } from "@/features/auth/components/account/settings-dialog-provider";
import { UserAvatar } from "@/features/auth/components/parts/user-avatar";
import { authClient } from "@/lib/auth/client";

/**
 * The signed-in user at the bottom of the sidebar. Opens a menu with
 * settings, the other accounts signed in on this browser, "add another
 * account" and log out.
 */
export function NavUser() {
  const router = useRouter();
  const { isMobile } = useSidebar();
  const { openSettings } = useSettingsDialog();
  const { data: session } = authClient.useSession();
  const [accounts, setAccounts] = useState<DeviceAccount[]>([]);

  // The session loads in the browser, so a placeholder keeps the footer steady.
  if (!session) return <SidebarProfileSkeleton />;

  const { user } = session;
  const otherAccounts = accounts.filter(
    (account) => account.token !== session.session.token,
  );

  /** Switches to another signed-in account and reloads the page for it. */
  async function handleSwitch(token: string) {
    await switchAccount(token);
    router.refresh();
  }

  /** Logs out; with another account signed in, that is a switch too. */
  async function handleLogOut() {
    if ((await logOut()) === "switched") router.refresh();
    else router.replace("/login");
  }

  const identity = (
    <>
      <UserAvatar name={user.name} image={user.image} className="rounded-lg" />
      <div className="grid flex-1 text-left text-sm leading-tight">
        <span className="truncate font-medium">{user.name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {user.email}
        </span>
      </div>
    </>
  );

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu
          onOpenChange={(open) => {
            // Fetched on open, so the list is never stale.
            if (open) listDeviceAccounts().then(setAccounts);
          }}
        >
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="aria-expanded:bg-muted"
                aria-label="Open account menu"
              />
            }
          >
            {identity}
            <EllipsisVertical aria-hidden="true" className="ml-auto size-4" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="min-w-56"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <div className="flex items-center gap-2 px-1 py-1.5">
              {identity}
            </div>

            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => openSettings()}>
              <Settings aria-hidden="true" />
              Settings
            </DropdownMenuItem>

            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {otherAccounts.length > 0 && (
                <DropdownMenuLabel>Switch account</DropdownMenuLabel>
              )}
              {otherAccounts.map((account) => (
                <DropdownMenuItem
                  key={account.token}
                  onClick={() => handleSwitch(account.token)}
                >
                  <UserAvatar
                    name={account.name}
                    image={account.image}
                    size="sm"
                  />
                  <span className="min-w-0">
                    <span className="block truncate">{account.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {account.email}
                    </span>
                  </span>
                </DropdownMenuItem>
              ))}
              <DropdownMenuItem onClick={() => router.push("/login")}>
                <UserPlus aria-hidden="true" />
                Add another account
              </DropdownMenuItem>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogOut}>
              <LogOut aria-hidden="true" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
