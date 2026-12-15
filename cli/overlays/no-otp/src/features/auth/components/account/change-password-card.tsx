"use client";

import { CircleCheck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { passwordChange } from "@/features/auth/api/password-reset";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import {
  type NewPasswordField,
  NewPasswordFields,
  validateNewPassword,
} from "@/features/auth/components/parts/new-password-fields";
import { PasswordInput } from "@/features/auth/components/parts/password-input";
import { cn } from "@/lib/utils";

interface ChangePasswordCardProps {
  /** The signed-in user's email, so password managers update the right entry. */
  email: string;
  className?: string;
}

type Errors = Partial<Record<NewPasswordField | "current" | "form", string>>;

/**
 * Changes the signed-in user's password: the current one, then the new one
 * twice. Other sessions of the account are signed out.
 */
export function ChangePasswordCard({
  email,
  className,
}: ChangePasswordCardProps) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  /** Clears errors and the "updated" notice once the user edits again. */
  function edited() {
    setErrors({});
    setSaved(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Errors = {
      ...(current ? {} : { current: "Current password is required." }),
      ...validateNewPassword(password, confirmPassword),
    };
    setErrors(next);
    if (Object.keys(next).length) return;

    setIsLoading(true);
    try {
      await passwordChange.onChangePassword(current, password);
      setCurrent("");
      setPassword("");
      setConfirmPassword("");
      setSaved(true);
    } catch (err) {
      setErrors({
        form:
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className={cn("w-full max-w-md p-6 md:p-8", className)}>
      <form noValidate method="post" onSubmit={handleSubmit}>
        {/* Lets password managers save the new password against the right account */}
        <input
          type="email"
          autoComplete="username"
          value={email}
          readOnly
          hidden
        />
        <FieldGroup className="gap-4">
          <FormHeader
            title="Change your password"
            description="Other devices signed in to your account will be signed out."
          />
          <FormAlert title="Something went wrong" message={errors.form} />
          {saved && (
            <Alert>
              <CircleCheck />
              <AlertTitle>Password updated</AlertTitle>
            </Alert>
          )}

          <Field data-invalid={!!errors.current} className="gap-1.5">
            <FieldLabel htmlFor="current-password">Current password</FieldLabel>
            <PasswordInput
              id="current-password"
              name="currentPassword"
              autoComplete="current-password"
              required
              disabled={isLoading}
              value={current}
              aria-invalid={!!errors.current}
              aria-describedby={
                errors.current ? "current-password-error" : undefined
              }
              onChange={(e) => {
                setCurrent(e.target.value);
                edited();
              }}
            />
            {errors.current && (
              <FieldError id="current-password-error">
                {errors.current}
              </FieldError>
            )}
          </Field>

          <NewPasswordFields
            password={password}
            confirmPassword={confirmPassword}
            onPasswordChange={(value) => {
              setPassword(value);
              edited();
            }}
            onConfirmPasswordChange={(value) => {
              setConfirmPassword(value);
              edited();
            }}
            errors={errors}
            disabled={isLoading}
          />

          <Field>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Spinner />}
              {isLoading ? "Saving..." : "Change password"}
            </Button>
          </Field>
        </FieldGroup>
      </form>
    </Card>
  );
}
