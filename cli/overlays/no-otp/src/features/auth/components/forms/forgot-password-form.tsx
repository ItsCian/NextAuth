"use client";

import { MailCheck } from "lucide-react";
import { type ComponentProps, type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { AuthCard } from "@/features/auth/components/parts/auth-card";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";

interface ForgotPasswordFormProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** Email a reset link. Throw an `Error` to show its message. */
  onRequestLink: (email: string) => Promise<void>;
}

/** Loose email check, to catch typos. The server does the real check. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The "forgot password" screen: asks for an email, sends a reset link, then
 * says to check the inbox.
 */
export function ForgotPasswordForm({
  onRequestLink,
  ...props
}: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<{ email?: string; form?: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = email.trim();
    if (!value) return setError({ email: "Email is required." });
    if (!EMAIL.test(value))
      return setError({ email: "Enter a valid email address." });

    setError({});
    setIsLoading(true);
    try {
      await onRequestLink(value);
      setSentTo(value);
    } catch (err) {
      setError({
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
    <AuthCard {...props}>
      <div className="p-6 md:p-8">
        {sentTo ? (
          <FieldGroup className="items-center gap-4 py-8">
            <MailCheck aria-hidden="true" className="size-12 text-primary" />
            <FormHeader
              title="Check your email"
              description={`If an account exists for ${sentTo}, we sent it a link to reset the password.`}
            />
            <FieldDescription className="text-center">
              <a href="/login">Back to log in</a>
            </FieldDescription>
          </FieldGroup>
        ) : (
          <form noValidate method="post" onSubmit={handleSubmit}>
            <FieldGroup className="gap-4">
              <FormHeader
                title="Forgot your password?"
                description="Enter your email and we'll send you a reset link."
              />
              <FormAlert title="Something went wrong" message={error.form} />

              <Field data-invalid={!!error.email} className="gap-1.5">
                <FieldLabel htmlFor="reset-email">Email</FieldLabel>
                <Input
                  id="reset-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="m@example.com"
                  required
                  disabled={isLoading}
                  value={email}
                  aria-invalid={!!error.email}
                  aria-describedby={
                    error.email ? "reset-email-error" : undefined
                  }
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError({});
                  }}
                />
                {error.email && (
                  <FieldError id="reset-email-error">{error.email}</FieldError>
                )}
              </Field>

              <Field>
                <Button type="submit" disabled={isLoading}>
                  {isLoading && <Spinner />}
                  {isLoading ? "Sending..." : "Send reset link"}
                </Button>
              </Field>

              <FieldDescription className="text-center">
                Remembered it? <a href="/login">Back to log in</a>
              </FieldDescription>
            </FieldGroup>
          </form>
        )}
      </div>
    </AuthCard>
  );
}
