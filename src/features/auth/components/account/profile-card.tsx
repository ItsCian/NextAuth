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
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import { UserAvatar } from "@/features/auth/components/parts/user-avatar";
import { cn } from "@/lib/utils";

interface ProfileCardProps {
  /** The signed-in user. */
  user: { name: string; email: string; image?: string | null };
  /** Save a new display name. */
  onUpdateName: (name: string) => Promise<void>;
  className?: string;
}

/** Longest display name accepted. */
const MAX_NAME_LENGTH = 100;

/**
 * The user's profile: picture, editable display name and read-only email.
 * The Save button only turns on once the name has changed.
 */
export function ProfileCard({
  user,
  onUpdateName,
  className,
}: ProfileCardProps) {
  const [name, setName] = useState(user.name);
  const [errors, setErrors] = useState<{ name?: string; form?: string }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const changed = name.trim() !== user.name;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = name.trim();
    if (!next) {
      setErrors({ name: "Name is required." });
      event.currentTarget
        .querySelector<HTMLInputElement>('[name="name"]')
        ?.focus();
      return;
    }

    setIsSaving(true);
    try {
      await onUpdateName(next);
      setName(next);
      setSaved(true);
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : "Unable to save your name.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className={cn("w-full max-w-md p-6 md:p-8", className)}>
      <form noValidate onSubmit={handleSubmit}>
        <FieldGroup className="gap-4">
          <div className="flex flex-col items-center gap-3">
            <UserAvatar
              name={name || user.name}
              image={user.image}
              className="size-16 text-lg"
            />
            <FormHeader
              title="Profile"
              description="This is how you appear across the app."
            />
          </div>

          <FormAlert
            title={errors.form ? "Something went wrong" : "Check your details"}
            message={
              errors.form ??
              (errors.name ? "Please fix the field marked in red." : null)
            }
          />

          <Field data-invalid={!!errors.name} className="gap-1.5">
            <FieldLabel htmlFor="profile-name">Name</FieldLabel>
            <Input
              id="profile-name"
              name="name"
              autoComplete="name"
              maxLength={MAX_NAME_LENGTH}
              required
              disabled={isSaving}
              value={name}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "profile-name-error" : undefined}
              onChange={(e) => {
                setName(e.target.value);
                setErrors({});
                setSaved(false);
              }}
            />
            {errors.name && (
              <FieldError id="profile-name-error">{errors.name}</FieldError>
            )}
          </Field>

          <Field className="gap-1.5">
            <FieldLabel htmlFor="profile-email">Email</FieldLabel>
            <Input
              id="profile-email"
              type="email"
              value={user.email}
              readOnly
              disabled
            />
            <FieldDescription>
              Your email is used to log in and can&apos;t be changed here.
            </FieldDescription>
          </Field>

          <Field>
            <Button type="submit" disabled={!changed || isSaving}>
              {isSaving && <Spinner />}
              {isSaving ? "Saving..." : "Save changes"}
            </Button>
            <output className="text-center text-sm text-muted-foreground empty:sr-only">
              {saved && !changed ? "Your name has been saved." : null}
            </output>
          </Field>
        </FieldGroup>
      </form>
    </Card>
  );
}
