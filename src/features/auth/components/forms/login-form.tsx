"use client";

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
import { PasswordInput } from "@/features/auth/components/parts/password-input";
import {
  SocialButtons,
  type SocialProvider,
} from "@/features/auth/components/parts/social-buttons";

interface LoginFormProps extends Omit<ComponentProps<"div">, "children"> {
  onLogin: (data: { email: string; password: string }) => Promise<void>;
  onSocialLogin?: (provider: SocialProvider) => void;
}

type Errors = { email?: string; password?: string; form?: string };

export function LoginForm({
  onLogin,
  onSocialLogin,
  ...props
}: LoginFormProps) {
  const [errors, setErrors] = useState<Errors>({});
  const [isLoading, setIsLoading] = useState(false);

  function clearError(name: "email" | "password") {
    setErrors((current) => ({
      ...current,
      [name]: undefined,
      form: undefined,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));

    const next: Errors = {};
    if (!email) next.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      next.email = "Enter a valid email address.";
    if (!password) next.password = "Password is required.";
    setErrors(next);

    const firstInvalid = Object.keys(next)[0];
    if (firstInvalid) {
      form.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setIsLoading(true);
    try {
      await onLogin({ email, password });
    } catch (err) {
      setErrors({
        form:
          err instanceof Error
            ? err.message
            : "Unable to log in. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthCard {...props}>
      {/* method="post" keeps credentials out of the URL if submitted before hydration */}
      <form
        noValidate
        method="post"
        onSubmit={handleSubmit}
        className="p-6 md:p-8"
      >
        <FieldGroup className="gap-4">
          <FormHeader
            title="Welcome back"
            description="Log in to your Acme Inc account"
          />

          <FormAlert
            title={errors.form ? "Login failed" : "Check your details"}
            message={
              errors.form ??
              (errors.email || errors.password
                ? "Please fix the fields marked in red."
                : null)
            }
          />

          <Field data-invalid={!!errors.email} className="gap-1.5">
            <FieldLabel htmlFor="login-email">Email</FieldLabel>
            <Input
              id="login-email"
              name="email"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              onChange={() => clearError("email")}
              type="email"
              autoComplete="email"
              placeholder="m@example.com"
              required
              disabled={isLoading}
            />
            {errors.email && (
              <FieldError id="login-email-error">{errors.email}</FieldError>
            )}
          </Field>

          <Field data-invalid={!!errors.password} className="gap-1.5">
            <div className="flex items-center">
              <FieldLabel htmlFor="login-password">Password</FieldLabel>
              <a
                href="/forgot-password"
                className="ml-auto text-sm underline-offset-4 hover:underline"
              >
                Forgot your password?
              </a>
            </div>
            <PasswordInput
              id="login-password"
              name="password"
              aria-invalid={!!errors.password}
              aria-describedby={
                errors.password ? "login-password-error" : undefined
              }
              onChange={() => clearError("password")}
              autoComplete="current-password"
              required
              disabled={isLoading}
            />
            {errors.password && (
              <FieldError id="login-password-error">
                {errors.password}
              </FieldError>
            )}
          </Field>

          <Field>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Spinner />}
              {isLoading ? "Logging in..." : "Log in"}
            </Button>
          </Field>

          {onSocialLogin && (
            <SocialButtons onSelect={onSocialLogin} disabled={isLoading} />
          )}

          <FieldDescription className="text-center">
            Don&apos;t have an account? <a href="/signup">Sign up</a>
          </FieldDescription>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
