"use client";

import { Mail, Trash2, X } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import { UserAvatar } from "@/features/auth/components/parts/user-avatar";
import {
  primaryRole,
  ROLE_INFO,
  ROLES,
  type Role,
} from "@/features/organizations/api/organizations";
import { cn } from "@/lib/utils";

/** A member as the card shows it. */
export interface MemberItem {
  id: string;
  role: string;
  user: { name: string; email: string; image?: string | null };
}

/** An invitation as the card shows it. */
export interface InvitationItem {
  id: string;
  email: string;
  role: string | null;
  status: string;
  expiresAt: Date | string;
}

interface MembersCardProps {
  /** Everyone in the organization. */
  members: MemberItem[];
  /** Invitations still waiting for an answer. */
  invitations: InvitationItem[];
  /** The signed-in user's membership id, to mark "You" and hide self-actions. */
  currentMemberId: string | null;
  /** The signed-in user's role. Only owners can make others owner. */
  currentRole: Role;
  /** Shows the invite form. */
  canInvite: boolean;
  /** Shows "Cancel" on pending invitations. */
  canCancelInvitation: boolean;
  /** Shows the role picker and "Remove" on other members. */
  canManageMembers: boolean;
  /** Invite someone by email. Throw an `Error` to show its message. */
  onInvite: (email: string, role: Role) => Promise<void>;
  onCancelInvitation: (invitationId: string) => Promise<void>;
  onUpdateRole: (memberId: string, role: Role) => Promise<void>;
  onRemove: (memberId: string) => Promise<void>;
  className?: string;
}

/** Loose email check, to catch typos. The server does the real check. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Formats dates in the user's locale, e.g. "Dec 14, 2026". */
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/** Select options for a role picker. */
function roleItems(roles: readonly Role[]) {
  return roles.map((role) => ({ value: role, label: ROLE_INFO[role].label }));
}

/**
 * Members of the active organization: invite people, change roles, remove
 * members and cancel pending invitations. Controls only appear for roles
 * that are allowed to use them; the server checks every action again.
 */
export function MembersCard({
  members,
  invitations,
  currentMemberId,
  currentRole,
  canInvite,
  canCancelInvitation,
  canManageMembers,
  onInvite,
  onCancelInvitation,
  onUpdateRole,
  onRemove,
  className,
}: MembersCardProps) {
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("member");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** Id of the row or form whose action is running. */
  const [busyId, setBusyId] = useState<string | null>(null);

  // Admins can't hand out ownership; owners can give any role.
  const assignable = currentRole === "owner" ? ROLES : ROLES.slice(1);
  const pending = invitations.filter((item) => item.status === "pending");

  /**
   * Runs an action with a spinner on one row, showing errors in the alert.
   *
   * @param id - The row (or "invite") whose button shows the spinner.
   * @param action - The call to make.
   */
  async function run(id: string, action: () => Promise<void>) {
    setError(null);
    setNotice(null);
    setBusyId(id);
    try {
      await action();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = email.trim();
    if (!EMAIL.test(value)) {
      setEmailError(
        value ? "Enter a valid email address." : "Email is required.",
      );
      return;
    }
    const sent = await run("invite", () => onInvite(value, inviteRole));
    if (sent) {
      setEmail("");
      setNotice(`Invitation sent to ${value}.`);
    }
  }

  return (
    <Card className={cn("w-full max-w-md p-6 md:p-8", className)}>
      <FieldGroup className="gap-4">
        <FormHeader
          title="Members"
          description="People who can access this organization."
        />

        <FormAlert title="Something went wrong" message={error} />

        {canInvite && (
          <form noValidate onSubmit={handleInvite}>
            <Field data-invalid={!!emailError} className="gap-1.5">
              <FieldLabel htmlFor="invite-email">Invite by email</FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="invite-email"
                  type="email"
                  autoComplete="off"
                  placeholder="colleague@example.com"
                  value={email}
                  disabled={busyId === "invite"}
                  aria-invalid={!!emailError}
                  aria-describedby={
                    emailError ? "invite-email-error" : undefined
                  }
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError(null);
                  }}
                />
                <Select
                  items={roleItems(assignable)}
                  value={inviteRole}
                  onValueChange={(value) =>
                    value && setInviteRole(value as Role)
                  }
                >
                  <SelectTrigger aria-label="Role" className="w-28 shrink-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {assignable.map((role) => (
                      <SelectItem key={role} value={role}>
                        {ROLE_INFO[role].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="submit" disabled={busyId === "invite"}>
                  {busyId === "invite" ? (
                    <Spinner />
                  ) : (
                    <Mail aria-hidden="true" />
                  )}
                  Invite
                </Button>
              </div>
              {emailError && (
                <FieldError id="invite-email-error">{emailError}</FieldError>
              )}
              <output className="text-sm text-muted-foreground empty:sr-only">
                {notice}
              </output>
            </Field>
          </form>
        )}

        <ul aria-label="Members" className="divide-y rounded-md border">
          {members.map((member) => {
            const role = primaryRole(member.role);
            const isSelf = member.id === currentMemberId;
            // Only owners may change or remove an owner.
            const editable =
              canManageMembers &&
              !isSelf &&
              (role !== "owner" || currentRole === "owner");
            return (
              <li key={member.id} className="flex items-center gap-3 p-3">
                <UserAvatar name={member.user.name} image={member.user.image} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {member.user.name}
                    {isSelf && (
                      <span className="text-muted-foreground"> (you)</span>
                    )}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.user.email}
                  </p>
                </div>

                {editable ? (
                  <>
                    <Select
                      items={roleItems(assignable)}
                      value={role}
                      disabled={busyId === member.id}
                      onValueChange={(value) =>
                        value &&
                        value !== role &&
                        run(member.id, () =>
                          onUpdateRole(member.id, value as Role),
                        )
                      }
                    >
                      <SelectTrigger
                        size="sm"
                        aria-label={`Role of ${member.user.name}`}
                        className="w-28"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {assignable.map((option) => (
                          <SelectItem key={option} value={option}>
                            {ROLE_INFO[option].label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Remove ${member.user.name}`}
                      disabled={busyId === member.id}
                      onClick={() => run(member.id, () => onRemove(member.id))}
                    >
                      {busyId === member.id ? (
                        <Spinner />
                      ) : (
                        <Trash2 aria-hidden="true" />
                      )}
                    </Button>
                  </>
                ) : (
                  <Badge variant="secondary">{ROLE_INFO[role].label}</Badge>
                )}
              </li>
            );
          })}
        </ul>

        {pending.length > 0 && (
          <>
            <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
              Pending invitations
            </FieldSeparator>
            <ul
              aria-label="Pending invitations"
              className="divide-y rounded-md border"
            >
              {pending.map((invitation) => (
                <li key={invitation.id} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {invitation.email}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {ROLE_INFO[primaryRole(invitation.role)].label} · Expires{" "}
                      {dateFormat.format(new Date(invitation.expiresAt))}
                    </p>
                  </div>
                  {canCancelInvitation && (
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Cancel invitation for ${invitation.email}`}
                      disabled={busyId === invitation.id}
                      onClick={() =>
                        run(invitation.id, () =>
                          onCancelInvitation(invitation.id),
                        )
                      }
                    >
                      {busyId === invitation.id ? (
                        <Spinner />
                      ) : (
                        <X aria-hidden="true" />
                      )}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </FieldGroup>
    </Card>
  );
}
