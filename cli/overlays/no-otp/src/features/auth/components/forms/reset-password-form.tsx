"use client";

import { CircleCheck, CircleX } from "lucide-react";
import { type ComponentProps, type FormEvent, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { AuthCard } from "@/features/auth/components/parts/auth-card";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import {
  type NewPasswordField,
  NewPasswordFields,
  validateNewPassword,
} from "@/features/auth/components/parts/new-password-fields";

interface ResetPasswordFormProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** Token from the reset link, or `null` when the link is invalid or expired. */
  token: string | null;
  /** Set the new password. Throw an `Error` to show its message. */
  onResetPassword: (token: string, password: string) => Promise<void>;
}

/**
 * The page a reset link opens: choose a new password, then go to login.
 * An invalid or expired link offers to send a new one.
 */
export function ResetPasswordForm({
  token,
  onResetPassword,
  ...props
}: ResetPasswordFormProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<
    Partial<Record<NewPasswordField | "form", string>>
  >({});
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const next = validateNewPassword(password, confirmPassword);
    setErrors(next);
    if (Object.keys(next).length) return;

    setIsLoading(true);
    try {
      await onResetPassword(token, password);
      setDone(true);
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

  let content: React.ReactNode;
  if (!token)
    content = (
      <FieldGroup className="items-center gap-4 py-8">
        <CircleX aria-hidden="true" className="size-12 text-destructive" />
        <FormHeader
          title="This link has expired"
          description="Reset links work once and only for a short time. Ask for a new one."
        />
        <a
          href="/forgot-password"
          className={buttonVariants({ className: "w-full" })}
        >
          Send a new link
        </a>
      </FieldGroup>
    );
  else if (done)
    content = (
      <FieldGroup className="items-center gap-4 py-8">
        <CircleCheck aria-hidden="true" className="size-12 text-green-600" />
        <FormHeader
          title="Password updated"
          description="You can now log in with your new password."
        />
        <a href="/login" className={buttonVariants({ className: "w-full" })}>
          Back to log in
        </a>
      </FieldGroup>
    );
  else
    content = (
      <form noValidate method="post" onSubmit={handleSubmit}>
        <FieldGroup className="gap-4">
          <FormHeader
            title="Set a new password"
            description="Choose a password you don't use anywhere else."
          />
          <FormAlert title="Something went wrong" message={errors.form} />
          <NewPasswordFields
            password={password}
            confirmPassword={confirmPassword}
            onPasswordChange={(value) => {
              setPassword(value);
              setErrors({});
            }}
            onConfirmPasswordChange={(value) => {
              setConfirmPassword(value);
              setErrors({});
            }}
            errors={errors}
            disabled={isLoading}
          />
          <Field>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Spinner />}
              {isLoading ? "Saving..." : "Reset password"}
            </Button>
          </Field>
        </FieldGroup>
      </form>
    );

  return (
    <AuthCard {...props}>
      <div className="p-6 md:p-8">{content}</div>
    </AuthCard>
  );
}
