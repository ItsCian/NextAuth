import { authClient } from "@/lib/auth/client";

/** The roles a member can have, from most to least access (Better Auth defaults). */
export const ROLES = ["owner", "admin", "member"] as const;
/** A member's role in an organization. */
export type Role = (typeof ROLES)[number];

/** Labels and one-line explanations of each role, for pickers and badges. */
export const ROLE_INFO: Record<Role, { label: string; description: string }> = {
  owner: {
    label: "Owner",
    description: "Full access, including deleting the organization.",
  },
  admin: {
    label: "Admin",
    description: "Can edit the organization and manage members.",
  },
  member: { label: "Member", description: "Can use the organization." },
};

/** A workspace in the switcher: the personal one, or an organization. */
export interface Workspace {
  /** Organization id, or `null` for the personal workspace. */
  id: string | null;
  name: string;
  /** Second line in the switcher. */
  description: string;
  logo?: string | null;
}

/**
 * Turns a name into a URL-safe slug: lowercase letters, digits and dashes.
 *
 * @example slugify("Acme Inc.") // "acme-inc"
 */
export function slugify(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

/** Whether a slug is valid: what {@link slugify} produces, and not empty. */
export function isValidSlug(slug: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

/**
 * The highest role in a stored role value. Better Auth stores several roles
 * as a comma-separated string, e.g. `"admin,owner"`.
 *
 * @param value - The member's role field.
 */
export function primaryRole(value: string | null | undefined): Role {
  const roles = (value ?? "").split(",").map((role) => role.trim());
  return ROLES.find((role) => roles.includes(role)) ?? "member";
}

/**
 * The workspaces the user can switch between, and the active one.
 * The personal workspace (no organization) is always first.
 */
export function useWorkspaces() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const { data: organizations, isPending: listPending } =
    authClient.useListOrganizations();

  const personal: Workspace | null = session
    ? {
        id: null,
        name: session.user.name,
        description: "Personal workspace",
        logo: session.user.image,
      }
    : null;

  const workspaces: Workspace[] = personal
    ? [
        personal,
        ...(organizations ?? []).map((organization) => ({
          id: organization.id,
          name: organization.name,
          description: "Organization",
          logo: organization.logo,
        })),
      ]
    : [];

  const activeId = session?.session.activeOrganizationId ?? null;

  return {
    workspaces,
    activeWorkspace:
      workspaces.find((workspace) => workspace.id === activeId) ?? personal,
    isLoading: sessionPending || listPending,
  };
}

/**
 * The active organization with its members and invitations, and the
 * signed-in user's role in it. `organization` is `null` in the personal
 * workspace. Both refresh by themselves after any organization change.
 */
export function useActiveOrganization() {
  const { data: session } = authClient.useSession();
  const { data: cachedOrganization, isPending } =
    authClient.useActiveOrganization();
  const { data: cachedMember } = authClient.useActiveMember();

  // Right after switching account the cached queries may still hold the
  // previous account's organization and membership until they refetch.
  // Only use data that matches the session signed in now.
  const organization =
    cachedOrganization &&
    cachedOrganization.id === session?.session.activeOrganizationId
      ? cachedOrganization
      : null;
  const member =
    organization &&
    cachedMember?.userId === session?.user.id &&
    cachedMember?.organizationId === organization.id
      ? cachedMember
      : null;
  const role = primaryRole(member?.role);

  /**
   * Whether the user's role allows an action. The server checks again:
   * this only decides which controls to show.
   */
  function can(permissions: Record<string, string[]>) {
    return authClient.organization.checkRolePermission({
      role,
      permissions,
    });
  }

  return {
    organization,
    isLoading: isPending,
    /** The signed-in user's membership, for "you" labels and self-checks. */
    memberId: member?.id ?? null,
    role,
    canUpdate: can({ organization: ["update"] }),
    canDelete: can({ organization: ["delete"] }),
    canInvite: can({ invitation: ["create"] }),
    canCancelInvitation: can({ invitation: ["cancel"] }),
    canManageMembers: can({ member: ["update", "delete"] }),
  };
}

/**
 * Throws an `Error` with the server's message, or a fallback.
 *
 * @param error - The error object from the auth client, if any.
 * @param fallback - Message used when the server sent none.
 */
function check(
  error: { message?: string } | null | undefined,
  fallback: string,
) {
  if (error) throw new Error(error.message ?? fallback);
}

/**
 * Organization actions. Each throws an `Error` with a message ready to show.
 * Lists and the active organization refresh by themselves afterwards;
 * server-rendered pages need `router.refresh()`.
 */
export const organizationActions = {
  /**
   * Switches workspace.
   *
   * @param organizationId - The organization, or `null` for the personal workspace.
   */
  async setActive(organizationId: string | null) {
    const { error } = await authClient.organization.setActive({
      organizationId,
    });
    check(error, "Unable to switch workspace.");
  },

  /**
   * Creates an organization with the user as owner, and switches to it.
   *
   * @param data - Display name and URL slug (see {@link slugify}).
   */
  async create({ name, slug }: { name: string; slug: string }) {
    const { error } = await authClient.organization.create({ name, slug });
    check(error, "Unable to create the organization.");
  },

  /**
   * Whether a slug is still free.
   *
   * @param slug - The slug to check.
   */
  async isSlugAvailable(slug: string) {
    const { data, error } = await authClient.organization.checkSlug({ slug });
    // The server answers with an error when the slug is taken.
    return !error && !!data?.status;
  },

  /**
   * Renames the organization or changes its slug.
   *
   * @param organizationId - The organization to update.
   * @param data - The new name and slug.
   */
  async update(organizationId: string, data: { name: string; slug: string }) {
    const { error } = await authClient.organization.update({
      organizationId,
      data,
    });
    check(error, "Unable to save the organization.");
  },

  /**
   * Deletes the organization with its members and invitations. Owner only.
   *
   * @param organizationId - The organization to delete.
   */
  async remove(organizationId: string) {
    const { error } = await authClient.organization.delete({ organizationId });
    check(error, "Unable to delete the organization.");
  },

  /**
   * Leaves the organization. The last owner can't leave: they must hand
   * ownership over or delete the organization.
   *
   * @param organizationId - The organization to leave.
   */
  async leave(organizationId: string) {
    const { error } = await authClient.organization.leave({ organizationId });
    check(error, "Unable to leave the organization.");
  },
};

/** Member and invitation actions on the active organization. */
export const memberActions = {
  /**
   * Invites someone by email. They get a link to accept (in development the
   * link is printed in the server terminal as `[INVITE]`).
   *
   * @param email - Who to invite.
   * @param role - The role they get once they accept.
   */
  async invite(email: string, role: Role) {
    const { error } = await authClient.organization.inviteMember({
      email,
      role,
    });
    check(error, "Unable to send the invitation.");
  },

  /**
   * Withdraws a pending invitation. Its link stops working.
   *
   * @param invitationId - The invitation to cancel.
   */
  async cancelInvitation(invitationId: string) {
    const { error } = await authClient.organization.cancelInvitation({
      invitationId,
    });
    check(error, "Unable to cancel the invitation.");
  },

  /**
   * Changes a member's role.
   *
   * @param memberId - The membership to change.
   * @param role - The new role.
   */
  async updateRole(memberId: string, role: Role) {
    const { error } = await authClient.organization.updateMemberRole({
      memberId,
      role,
    });
    check(error, "Unable to change the role.");
  },

  /**
   * Removes a member from the organization.
   *
   * @param memberId - The membership to remove.
   */
  async remove(memberId: string) {
    const { error } = await authClient.organization.removeMember({
      memberIdOrEmail: memberId,
    });
    check(error, "Unable to remove the member.");
  },
};

/** The invitee's side of an invitation. */
export const invitationActions = {
  /**
   * Loads an invitation for the signed-in user. Fails if it was sent to
   * another email, was used, or has expired.
   *
   * @param invitationId - The id from the invitation link.
   */
  async get(invitationId: string) {
    const { data, error } = await authClient.organization.getInvitation({
      query: { id: invitationId },
    });
    check(error, "This invitation is no longer valid.");
    if (!data) throw new Error("This invitation is no longer valid.");
    return data;
  },

  /**
   * Joins the organization and makes it the active workspace.
   *
   * @param invitationId - The invitation to accept.
   */
  async accept(invitationId: string) {
    const { data, error } = await authClient.organization.acceptInvitation({
      invitationId,
    });
    check(error, "Unable to accept the invitation.");
    if (data) await organizationActions.setActive(data.member.organizationId);
  },

  /**
   * Declines the invitation.
   *
   * @param invitationId - The invitation to decline.
   */
  async reject(invitationId: string) {
    const { error } = await authClient.organization.rejectInvitation({
      invitationId,
    });
    check(error, "Unable to decline the invitation.");
  },
};
