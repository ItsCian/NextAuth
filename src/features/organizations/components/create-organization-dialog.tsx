"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { FormAlert } from "@/features/auth/components/parts/form-parts";
import {
  isValidSlug,
  slugify,
} from "@/features/organizations/api/organizations";

interface CreateOrganizationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Create the organization. The dialog closes once it resolves. */
  onCreate: (data: { name: string; slug: string }) => Promise<void>;
}

type Errors = { name?: string; slug?: string; form?: string };

/**
 * Asks for an organization's name and URL slug. The slug follows the name
 * until the user edits it by hand.
 */
export function CreateOrganizationDialog({
  open,
  onOpenChange,
  onCreate,
}: CreateOrganizationDialogProps) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [isCreating, setIsCreating] = useState(false);

  /** Clears the form, so the next opening starts empty. */
  function reset() {
    setName("");
    setSlug("");
    setSlugEdited(false);
    setErrors({});
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Errors = {};
    if (!name.trim()) next.name = "Name is required.";
    if (!slug) next.slug = "URL is required.";
    else if (!isValidSlug(slug))
      next.slug = "Use lowercase letters, numbers and dashes.";
    setErrors(next);

    const firstInvalid = Object.keys(next)[0];
    if (firstInvalid) {
      event.currentTarget
        .querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)
        ?.focus();
      return;
    }

    setIsCreating(true);
    try {
      await onCreate({ name: name.trim(), slug });
      reset();
      onOpenChange(false);
    } catch (err) {
      setErrors({
        form:
          err instanceof Error
            ? err.message
            : "Unable to create the organization.",
      });
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <form noValidate onSubmit={handleSubmit} className="grid gap-6">
          <DialogHeader>
            <DialogTitle>Create an organization</DialogTitle>
            <DialogDescription>
              Work together with others. You&apos;ll be its owner.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup className="gap-4">
            <FormAlert title="Something went wrong" message={errors.form} />

            <Field data-invalid={!!errors.name} className="gap-1.5">
              <FieldLabel htmlFor="organization-name">Name</FieldLabel>
              <Input
                id="organization-name"
                name="name"
                placeholder="Acme Inc."
                autoComplete="organization"
                maxLength={100}
                required
                disabled={isCreating}
                value={name}
                aria-invalid={!!errors.name}
                aria-describedby={
                  errors.name ? "organization-name-error" : undefined
                }
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugEdited) setSlug(slugify(e.target.value));
                  setErrors({});
                }}
              />
              {errors.name && (
                <FieldError id="organization-name-error">
                  {errors.name}
                </FieldError>
              )}
            </Field>

            <Field data-invalid={!!errors.slug} className="gap-1.5">
              <FieldLabel htmlFor="organization-slug">URL</FieldLabel>
              <Input
                id="organization-slug"
                name="slug"
                placeholder="acme-inc"
                maxLength={48}
                autoCapitalize="none"
                spellCheck={false}
                required
                disabled={isCreating}
                value={slug}
                aria-invalid={!!errors.slug}
                aria-describedby={
                  errors.slug
                    ? "organization-slug-error organization-slug-help"
                    : "organization-slug-help"
                }
                onChange={(e) => {
                  setSlug(e.target.value.toLowerCase());
                  setSlugEdited(true);
                  setErrors({});
                }}
              />
              {errors.slug && (
                <FieldError id="organization-slug-error">
                  {errors.slug}
                </FieldError>
              )}
              <FieldDescription id="organization-slug-help">
                A short, unique name used in links.
              </FieldDescription>
            </Field>
          </FieldGroup>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isCreating}>
              {isCreating && <Spinner />}
              {isCreating ? "Creating..." : "Create organization"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
