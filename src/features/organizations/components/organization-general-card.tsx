"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import { isValidSlug } from "@/features/organizations/api/organizations";
import { cn } from "@/lib/utils";

interface OrganizationGeneralCardProps {
  /** The active organization. */
  organization: { id: string; name: string; slug: string };
  /** Shows the form as editable. */
  canUpdate: boolean;
  /** Shows "Delete organization". */
  canDelete: boolean;
  /** Save the name and slug. Throw an `Error` to show its message. */
  onUpdate: (data: { name: string; slug: string }) => Promise<void>;
  /** Leave the organization, after the user confirms. */
  onLeave: () => Promise<void>;
  /** Delete the organization, after the user types its name. */
  onDelete: () => Promise<void>;
  className?: string;
}

type Errors = { name?: string; slug?: string; form?: string };

/**
 * The organization's name and URL, and a danger zone to leave or delete it.
 * Members without permission see the details read-only.
 */
export function OrganizationGeneralCard({
  organization,
  canUpdate,
  canDelete,
  onUpdate,
  onLeave,
  onDelete,
  className,
}: OrganizationGeneralCardProps) {
  const [name, setName] = useState(organization.name);
  const [slug, setSlug] = useState(organization.slug);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState<"save" | "leave" | "delete" | null>(null);
  const [confirming, setConfirming] = useState<"leave" | "delete" | null>(null);
  const [confirmName, setConfirmName] = useState("");
  const changed =
    name.trim() !== organization.name || slug !== organization.slug;

  /**
   * Runs an action with a spinner and shows its error in the alert.
   *
   * @param kind - Which button shows the spinner.
   * @param action - The call to make.
   */
  async function run(
    kind: "save" | "leave" | "delete",
    action: () => Promise<void>,
  ) {
    setErrors({});
    setBusy(kind);
    try {
      await action();
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : "Something went wrong.",
      });
    } finally {
      setBusy(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = "Name is required.";
    if (!isValidSlug(slug))
      next.slug = "Use lowercase letters, numbers and dashes.";
    setErrors(next);
    if (Object.keys(next).length) return;
    void run("save", () => onUpdate({ name: name.trim(), slug }));
  }

  const disabled = !canUpdate || busy !== null;

  return (
    <Card className={cn("w-full max-w-md p-6 md:p-8", className)}>
      <FieldGroup className="gap-4">
        <FormHeader
          title="Organization"
          description={
            canUpdate
              ? "Your organization's name and link."
              : "Only owners and admins can change these details."
          }
        />

        <FormAlert
          title={errors.form ? "Something went wrong" : "Check your details"}
          message={
            errors.form ??
            (errors.name || errors.slug
              ? "Please fix the fields marked in red."
              : null)
          }
        />

        <form noValidate onSubmit={handleSubmit}>
          <FieldGroup className="gap-4">
            <Field data-invalid={!!errors.name} className="gap-1.5">
              <FieldLabel htmlFor="org-settings-name">Name</FieldLabel>
              <Input
                id="org-settings-name"
                name="name"
                maxLength={100}
                disabled={disabled}
                value={name}
                aria-invalid={!!errors.name}
                aria-describedby={
                  errors.name ? "org-settings-name-error" : undefined
                }
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors({});
                }}
              />
              {errors.name && (
                <FieldError id="org-settings-name-error">
                  {errors.name}
                </FieldError>
              )}
            </Field>

            <Field data-invalid={!!errors.slug} className="gap-1.5">
              <FieldLabel htmlFor="org-settings-slug">URL</FieldLabel>
              <Input
                id="org-settings-slug"
                name="slug"
                maxLength={48}
                autoCapitalize="none"
                spellCheck={false}
                disabled={disabled}
                value={slug}
                aria-invalid={!!errors.slug}
                aria-describedby={
                  errors.slug ? "org-settings-slug-error" : undefined
                }
                onChange={(e) => {
                  setSlug(e.target.value.toLowerCase());
                  setErrors({});
                }}
              />
              {errors.slug && (
                <FieldError id="org-settings-slug-error">
                  {errors.slug}
                </FieldError>
              )}
            </Field>

            {canUpdate && (
              <Field>
                <Button type="submit" disabled={!changed || busy !== null}>
                  {busy === "save" && <Spinner />}
                  {busy === "save" ? "Saving..." : "Save changes"}
                </Button>
              </Field>
            )}
          </FieldGroup>
        </form>

        <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
          Danger zone
        </FieldSeparator>

        {confirming === "delete" ? (
          <Field className="gap-1.5">
            <FieldLabel htmlFor="org-delete-confirm">
              Type {organization.name} to confirm
            </FieldLabel>
            <Input
              id="org-delete-confirm"
              autoComplete="off"
              value={confirmName}
              disabled={busy !== null}
              onChange={(e) => setConfirmName(e.target.value)}
            />
            <FieldDescription>
              This deletes the organization, its members and invitations. It
              can&apos;t be undone.
            </FieldDescription>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setConfirming(null)}
                disabled={busy !== null}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={confirmName !== organization.name || busy !== null}
                onClick={() => run("delete", onDelete)}
              >
                {busy === "delete" && <Spinner />}
                Delete forever
              </Button>
            </div>
          </Field>
        ) : confirming === "leave" ? (
          <Field className="gap-1.5">
            <FieldDescription>
              You&apos;ll lose access to {organization.name} until someone
              invites you again.
            </FieldDescription>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setConfirming(null)}
                disabled={busy !== null}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={busy !== null}
                onClick={() => run("leave", onLeave)}
              >
                {busy === "leave" && <Spinner />}
                Leave
              </Button>
            </div>
          </Field>
        ) : (
          <Field>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirming("leave")}
            >
              Leave organization
            </Button>
            {canDelete && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  setConfirmName("");
                  setConfirming("delete");
                }}
              >
                Delete organization
              </Button>
            )}
          </Field>
        )}
      </FieldGroup>
    </Card>
  );
}
