"use client";

import {
  Building2,
  type LucideIcon,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { profileSettings } from "@/features/auth/api/account";
import {
  defaultPasskeyName,
  passkeySettings,
  usePasskeys,
} from "@/features/auth/api/passkeys";
import { twoFactorSettings } from "@/features/auth/api/two-factor";
import { ChangePasswordCard } from "@/features/auth/components/account/change-password-card";
import { PasskeysCard } from "@/features/auth/components/account/passkeys-card";
import { ProfileCard } from "@/features/auth/components/account/profile-card";
import { TwoFactorCard } from "@/features/auth/components/account/two-factor-card";
import {
  memberActions,
  organizationActions,
  useActiveOrganization,
} from "@/features/organizations/api/organizations";
import { MembersCard } from "@/features/organizations/components/members-card";
import { OrganizationGeneralCard } from "@/features/organizations/components/organization-general-card";

/** The signed-in user, as the settings sections need it. */
export interface SettingsUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  // #if twofactor
  twoFactorEnabled: boolean;
  // #endif
}

/** Sidebar groups, in order. */
const GROUPS = [
  "Account",
  // #if org
  "Organization",
  // #endif
] as const;

/** Every section of the settings dialog, in sidebar order. */
const SECTIONS = [
  { id: "profile", name: "Profile", icon: UserRound, group: "Account" },
  { id: "security", name: "Security", icon: ShieldCheck, group: "Account" },
  // #if org
  {
    id: "organization",
    name: "General",
    icon: Building2,
    group: "Organization",
  },
  { id: "members", name: "Members", icon: Users, group: "Organization" },
  // #endif
] as const satisfies readonly {
  id: string;
  name: string;
  icon: LucideIcon;
  group: (typeof GROUPS)[number];
}[];

/** Id of a settings section, such as "security". */
export type SettingsSection = (typeof SECTIONS)[number]["id"];

/**
 * Lets the cards fill the dialog's width, and stops them shrinking: the
 * scroll area is a fixed-height flex column, and a card that clips its
 * overflow would otherwise be squeezed to fit and lose its contents.
 */
const CARD_CLASS = "max-w-none shrink-0";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The signed-in user whose settings are shown. */
  user: SettingsUser;
  /** Section shown when the dialog opens. */
  defaultSection?: SettingsSection;
}

/**
 * Account settings in a dialog: sections in a sidebar on the left (tabs on
 * small screens), the chosen section on the right. Built on the shadcn
 * "sidebar in a dialog" pattern.
 */
export function SettingsDialog({
  open,
  onOpenChange,
  user,
  defaultSection = "profile",
}: SettingsDialogProps) {
  const [selected, setSelected] = useState<SettingsSection>(defaultSection);
  // #if org
  // The Organization group only shows while an organization is active.
  const { organization } = useActiveOrganization();
  const visible = SECTIONS.filter(
    (item) => item.group === "Account" || organization,
  );
  // After leaving or deleting the organization, its sections disappear:
  // fall back to the first section instead of showing nothing.
  const current = visible.find((item) => item.id === selected) ?? visible[0];
  // #else
  // const visible = SECTIONS;
  // const current = visible.find((item) => item.id === selected) ?? visible[0];
  // #endif
  const section = current.id;
  const setSection = setSelected;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 md:max-h-[600px] md:max-w-175 lg:max-w-200">
        <DialogTitle className="sr-only">Settings</DialogTitle>
        <DialogDescription className="sr-only">
          Manage your profile and how you log in.
        </DialogDescription>

        <SidebarProvider className="min-h-0 items-start">
          <Sidebar collapsible="none" className="hidden md:flex">
            <SidebarContent>
              {GROUPS.map((group) => {
                const items = visible.filter((item) => item.group === group);
                if (items.length === 0) return null;
                return (
                  <SidebarGroup key={group}>
                    <SidebarGroupLabel>{group}</SidebarGroupLabel>
                    <SidebarGroupContent>
                      <SidebarMenu>
                        {items.map((item) => (
                          <SidebarMenuItem key={item.id}>
                            <SidebarMenuButton
                              isActive={item.id === section}
                              aria-current={
                                item.id === section ? "page" : undefined
                              }
                              onClick={() => setSection(item.id)}
                            >
                              <item.icon />
                              <span>{item.name}</span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        ))}
                      </SidebarMenu>
                    </SidebarGroupContent>
                  </SidebarGroup>
                );
              })}
            </SidebarContent>
          </Sidebar>

          <main className="flex h-[560px] max-h-[85svh] flex-1 flex-col overflow-hidden">
            <header className="flex h-16 shrink-0 items-center gap-2 px-4 pr-12">
              <Breadcrumb className="hidden md:block">
                <BreadcrumbList>
                  <BreadcrumbItem>Settings</BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>{current.group}</BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>{current.name}</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>

              {/* The sidebar is hidden on small screens, so tabs take its place */}
              <nav
                aria-label="Settings sections"
                className="flex gap-1 overflow-x-auto md:hidden"
              >
                {visible.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    size="sm"
                    variant={item.id === section ? "secondary" : "ghost"}
                    aria-current={item.id === section ? "page" : undefined}
                    onClick={() => setSection(item.id)}
                  >
                    <item.icon aria-hidden="true" />
                    {item.name}
                  </Button>
                ))}
              </nav>
            </header>

            {/* pt-1, not pt-0: the cards' border is a ring drawn just outside
                them, which the scroll area would otherwise clip at the top */}
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 pt-1">
              <SectionContent section={section} user={user} />
            </div>
          </main>
        </SidebarProvider>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The cards of one settings section, wired to their APIs.
 * Only the visible section is mounted, so its data loads only when shown.
 */
function SectionContent({
  section,
  user,
}: {
  section: SettingsSection;
  user: SettingsUser;
}) {
  switch (section) {
    case "profile":
      return (
        <ProfileCard
          key={user.id}
          {...profileSettings}
          user={user}
          className={CARD_CLASS}
        />
      );
    case "security":
      return (
        <>
          <ChangePasswordCard
            key={user.id}
            email={user.email}
            className={CARD_CLASS}
          />
          {/* #if passkey */}
          <PasskeysSection />
          {/* #endif */}
          {/* #if twofactor */}
          {/* Keyed by user so switching accounts starts the flow fresh */}
          <TwoFactorCard
            key={user.id}
            {...twoFactorSettings}
            enabled={user.twoFactorEnabled}
            email={user.email}
            className={CARD_CLASS}
          />
          {/* #endif */}
        </>
      );
    // #if org
    case "organization":
    case "members":
      return <OrganizationSection section={section} />;
    // #endif
  }
}

// #if org

/**
 * The active organization's General or Members card, wired to the
 * organization API. Renders nothing while the organization loads.
 */
function OrganizationSection({
  section,
}: {
  section: "organization" | "members";
}) {
  const router = useRouter();
  const {
    organization,
    memberId,
    role,
    canUpdate,
    canDelete,
    canInvite,
    canCancelInvitation,
    canManageMembers,
  } = useActiveOrganization();
  if (!organization) return null;

  /** Back to the personal workspace after leaving or deleting. */
  async function exitOrganization() {
    await organizationActions.setActive(null);
    router.refresh();
  }

  if (section === "organization")
    return (
      <OrganizationGeneralCard
        // Keyed by id so switching organization resets the form
        key={organization.id}
        organization={organization}
        canUpdate={canUpdate}
        canDelete={canDelete}
        onUpdate={async (data) => {
          await organizationActions.update(organization.id, data);
          router.refresh();
        }}
        onLeave={async () => {
          await organizationActions.leave(organization.id);
          await exitOrganization();
        }}
        onDelete={async () => {
          await organizationActions.remove(organization.id);
          await exitOrganization();
        }}
        className={CARD_CLASS}
      />
    );

  return (
    <MembersCard
      key={organization.id}
      members={organization.members}
      invitations={organization.invitations}
      currentMemberId={memberId}
      currentRole={role}
      canInvite={canInvite}
      canCancelInvitation={canCancelInvitation}
      canManageMembers={canManageMembers}
      onInvite={memberActions.invite}
      onCancelInvitation={memberActions.cancelInvitation}
      onUpdateRole={memberActions.updateRole}
      onRemove={memberActions.remove}
      className={CARD_CLASS}
    />
  );
}
// #endif

// #if passkey
/** The passkeys card with its list. Kept separate so the list loads only when Security is shown. */
function PasskeysSection() {
  const { passkeys, isLoading, error } = usePasskeys();
  return (
    <PasskeysCard
      {...passkeySettings}
      passkeys={passkeys}
      isLoading={isLoading}
      loadError={error}
      getDefaultName={defaultPasskeyName}
      className={CARD_CLASS}
    />
  );
}
// #endif
