"use client";

import { Check, ChevronsUpDown, Plus } from "lucide-react";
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
  organizationActions,
  useWorkspaces,
  type Workspace,
} from "@/features/organizations/api/organizations";
import { CreateOrganizationDialog } from "@/features/organizations/components/create-organization-dialog";
import { cn } from "@/lib/utils";

/**
 * A workspace's logo, or its first letter on a coloured tile.
 *
 * @param workspace - The workspace to show.
 * @param className - Size and shape of the tile.
 */
function WorkspaceLogo({
  workspace,
  className,
}: {
  workspace: Workspace;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sidebar-primary font-semibold text-sidebar-primary-foreground",
        className,
      )}
    >
      {workspace.logo ? (
        // biome-ignore lint/performance/noImgElement: logos are small, user-supplied URLs
        <img src={workspace.logo} alt="" className="size-full object-cover" />
      ) : (
        workspace.name.charAt(0).toUpperCase()
      )}
    </div>
  );
}

/**
 * The active workspace at the top of the sidebar: the personal workspace or
 * an organization. Opens a list to switch, and to create an organization.
 */
export function OrganizationSwitcher() {
  const { isMobile } = useSidebar();
  const router = useRouter();
  const { workspaces, activeWorkspace, isLoading } = useWorkspaces();
  const [createOpen, setCreateOpen] = useState(false);

  if (isLoading || !activeWorkspace) return <SidebarProfileSkeleton />;

  /**
   * Switches workspace and reloads the page for it.
   *
   * @param id - Organization id, or `null` for the personal workspace.
   */
  async function handleSelect(id: string | null) {
    if (id === activeWorkspace?.id) return;
    await organizationActions.setActive(id);
    router.refresh();
  }

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton
                  size="lg"
                  className="aria-expanded:bg-sidebar-accent aria-expanded:text-sidebar-accent-foreground"
                  aria-label="Switch workspace"
                />
              }
            >
              <WorkspaceLogo
                workspace={activeWorkspace}
                className="size-8 text-sm"
              />
              <span className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">
                  {activeWorkspace.name}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {activeWorkspace.description}
                </span>
              </span>
              <ChevronsUpDown aria-hidden="true" className="ml-auto" />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              className="min-w-56"
              align="start"
              side={isMobile ? "bottom" : "right"}
              sideOffset={4}
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
                {workspaces.map((workspace) => (
                  <DropdownMenuItem
                    key={workspace.id ?? "personal"}
                    onClick={() => handleSelect(workspace.id)}
                    className="gap-2 p-2"
                  >
                    <WorkspaceLogo
                      workspace={workspace}
                      className="size-6 rounded-md text-xs"
                    />
                    <span className="truncate">{workspace.name}</span>
                    {workspace.id === activeWorkspace.id && (
                      <Check aria-label="Active" className="ml-auto" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>

              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setCreateOpen(true)}
                className="gap-2 p-2"
              >
                <div className="flex size-6 items-center justify-center rounded-md border">
                  <Plus aria-hidden="true" className="size-4" />
                </div>
                <span className="font-medium text-muted-foreground">
                  Create organization
                </span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <CreateOrganizationDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreate={async (data) => {
          await organizationActions.create(data);
          // The new organization is now active.
          router.refresh();
        }}
      />
    </>
  );
}
