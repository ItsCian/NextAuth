"use client";

import { CircleCheck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { OtpVerificationForm } from "@/features/auth/components/forms/otp-verification-form";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import { PasswordInput } from "@/features/auth/components/parts/password-input";
import { PasswordStrength } from "@/features/auth/components/parts/password-strength";
import { StepSlider } from "@/features/auth/components/parts/step-slider";

export interface PasswordResetFlowProps {
  /** Send a code. Resolve even if no account exists for this email. */
  onRequestCode: (email: string) => Promise<void>;
  /** Check the code and return a short-lived reset token. */
  onVerifyCode: (email: string, code: string) => Promise<string>;
  /** Set the new password, using the token from `onVerifyCode`. */
  onResetPassword: (token: string, password: string) => Promise<void>;
  /** The signed-in user's email. When set, the user isn't asked to type it. */
  email?: string;
  /** Shows a Cancel button on the first step. */
  onCancel?: () => void;
  /** Called from the success screen. Without it, the screen links to /login. */
  onDone?: () => void;
}

type FieldName = "email" | "password" | "confirmPassword";
type Errors = Partial<Record<FieldName | "form", string>>;

/** Index of each step in the slider. */
const STEPS = { email: 0, code: 1, password: 2, done: 3 };

/** Focuses the field of the first error, so the user lands on it. */
function focusFirst(form: HTMLFormElement, errors: Errors) {
  form
    .querySelector<HTMLInputElement>(`[name="${Object.keys(errors)[0]}"]`)
    ?.focus();
}

/**
 * Password reset in four steps: email, emailed code, new password, done.
 * Used by the forgot-password page and, with `email` set, from settings.
 */
export function PasswordResetFlow({
  onRequestCode,
  onVerifyCode,
  onResetPassword,
  email: accountEmail,
  onCancel,
  onDone,
}: PasswordResetFlowProps) {
  const [step, setStep] = useState(STEPS.email);
  const [typedEmail, setEmail] = useState("");
  const email = accountEmail ?? typedEmail;
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);

  function clearError(name: FieldName) {
    setErrors((current) => ({
      ...current,
      [name]: undefined,
      form: undefined,
    }));
  }

  async function run(action: () => Promise<void>) {
    setIsLoading(true);
    try {
      await action();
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

  function handleEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = email.trim();

    const next: Errors = {};
    if (!value) next.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
      next.email = "Enter a valid email address.";
    setErrors(next);
    if (next.email) return focusFirst(event.currentTarget, next);

    void run(async () => {
      await onRequestCode(value);
      setEmail(value);
      setAttempt((n) => n + 1); // fresh code form and resend timer
      setStep(STEPS.code);
    });
  }

  function handlePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const next: Errors = {};
    if (!password) next.password = "Password is required.";
    else if (password.length < 8) next.password = "Use at least 8 characters.";
    if (!confirmPassword)
      next.confirmPassword = "Please confirm your password.";
    else if (password !== confirmPassword)
      next.confirmPassword = "Passwords do not match.";
    setErrors(next);
    if (Object.keys(next).length) return focusFirst(event.currentTarget, next);

    void run(async () => {
      await onResetPassword(token, password);
      setPassword("");
      setConfirmPassword("");
      setStep(STEPS.done);
    });
  }

  function startOver() {
    setErrors({});
    setToken("");
    setPassword("");
    setConfirmPassword("");
    setStep(STEPS.email);
  }

  const alert = (
    <FormAlert
      title={errors.form ? "Something went wrong" : "Check your details"}
      message={
        errors.form ??
        (Object.values(errors).some(Boolean)
          ? "Please fix the fields marked in red."
          : null)
      }
    />
  );

  const emailPanel = (
    <form noValidate method="post" onSubmit={handleEmail}>
      <FieldGroup className="gap-4">
        <FormHeader
          title={
            accountEmail ? "Change your password" : "Forgot your password?"
          }
          description={
            accountEmail
              ? `We'll send a 6-digit code to ${accountEmail}.`
              : "Enter your email and we'll send you a 6-digit code."
          }
        />
        {step === STEPS.email && alert}

        {!accountEmail && (
          <Field data-invalid={!!errors.email} className="gap-1.5">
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
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "reset-email-error" : undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError("email");
              }}
            />
            {errors.email && (
              <FieldError id="reset-email-error">{errors.email}</FieldError>
            )}
          </Field>
        )}

        <Field>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Spinner />}
            {isLoading ? "Sending..." : "Send code"}
          </Button>
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancel
            </Button>
          )}
        </Field>

        {!accountEmail && (
          <FieldDescription className="text-center">
            Remembered it? <a href="/login">Back to log in</a>
          </FieldDescription>
        )}
      </FieldGroup>
    </form>
  );

  const codePanel = (
    <OtpVerificationForm
      key={attempt}
      active={step === STEPS.code}
      title="Check your email"
      description={`If an account exists for ${email}, we sent it a 6-digit code.`}
      onVerify={async (code) => {
        setToken(await onVerifyCode(email, code));
        setErrors({});
        setStep(STEPS.password);
      }}
      onResend={() => onRequestCode(email)}
      onBack={startOver}
    />
  );

  const passwordPanel = (
    <form noValidate method="post" onSubmit={handlePassword}>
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
          title="Set a new password"
          description="Choose a password you don't use anywhere else."
        />
        {step === STEPS.password && alert}

        <Field data-invalid={!!errors.password} className="gap-1.5">
          <FieldLabel htmlFor="new-password">New password</FieldLabel>
          <PasswordInput
            id="new-password"
            name="password"
            autoComplete="new-password"
            required
            disabled={isLoading}
            value={password}
            aria-invalid={!!errors.password}
            aria-describedby={
              errors.password ? "new-password-error" : undefined
            }
            onChange={(e) => {
              setPassword(e.target.value);
              clearError("password");
              clearError("confirmPassword");
            }}
          />
          {errors.password && (
            <FieldError id="new-password-error">{errors.password}</FieldError>
          )}
          <PasswordStrength password={password} />
        </Field>

        <Field data-invalid={!!errors.confirmPassword} className="gap-1.5">
          <FieldLabel htmlFor="new-password-confirm">
            Confirm password
          </FieldLabel>
          <PasswordInput
            id="new-password-confirm"
            name="confirmPassword"
            autoComplete="new-password"
            required
            disabled={isLoading}
            value={confirmPassword}
            aria-invalid={!!errors.confirmPassword}
            aria-describedby={
              errors.confirmPassword ? "new-password-confirm-error" : undefined
            }
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              clearError("confirmPassword");
            }}
          />
          {errors.confirmPassword && (
            <FieldError id="new-password-confirm-error">
              {errors.confirmPassword}
            </FieldError>
          )}
        </Field>

        <Field>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Spinner />}
            {isLoading ? "Saving..." : "Reset password"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={startOver}
            disabled={isLoading}
          >
            Start again
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );

  const donePanel = (
    <FieldGroup className="items-center gap-4 py-8">
      <CircleCheck aria-hidden="true" className="size-12 text-green-600" />
      <FormHeader
        title="Password updated"
        description="You can now log in with your new password."
      />
      {onDone ? (
        <Button
          type="button"
          className="w-full"
          onClick={() => {
            startOver();
            onDone();
          }}
        >
          Done
        </Button>
      ) : (
        <a href="/login" className={buttonVariants({ className: "w-full" })}>
          Back to log in
        </a>
      )}
    </FieldGroup>
  );

  return (
    <StepSlider
      step={step}
      panels={[
        { id: "email", content: emailPanel },
        { id: "code", content: codePanel },
        { id: "password", content: passwordPanel },
        { id: "done", content: donePanel },
      ]}
    />
  );
}
