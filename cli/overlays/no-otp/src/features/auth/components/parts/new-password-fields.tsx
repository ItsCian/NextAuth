"use client";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { PasswordInput } from "@/features/auth/components/parts/password-input";
import { PasswordStrength } from "@/features/auth/components/parts/password-strength";

/** Field names of {@link NewPasswordFields}, for error messages. */
export type NewPasswordField = "password" | "confirmPassword";

interface NewPasswordFieldsProps {
  password: string;
  confirmPassword: string;
  onPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  /** A message per invalid field. */
  errors: Partial<Record<NewPasswordField, string>>;
  disabled?: boolean;
}

/**
 * Checks a new password and its confirmation.
 *
 * @returns A message per invalid field, in on-screen order. Empty when valid.
 */
export function validateNewPassword(
  password: string,
  confirmPassword: string,
): Partial<Record<NewPasswordField, string>> {
  const errors: Partial<Record<NewPasswordField, string>> = {};
  if (!password) errors.password = "Password is required.";
  else if (password.length < 8) errors.password = "Use at least 8 characters.";
  if (!confirmPassword)
    errors.confirmPassword = "Please confirm your password.";
  else if (password !== confirmPassword)
    errors.confirmPassword = "Passwords do not match.";
  return errors;
}

/** "New password" with a strength meter, and "Confirm password". */
export function NewPasswordFields({
  password,
  confirmPassword,
  onPasswordChange,
  onConfirmPasswordChange,
  errors,
  disabled,
}: NewPasswordFieldsProps) {
  return (
    <>
      <Field data-invalid={!!errors.password} className="gap-1.5">
        <FieldLabel htmlFor="new-password">New password</FieldLabel>
        <PasswordInput
          id="new-password"
          name="password"
          autoComplete="new-password"
          required
          disabled={disabled}
          value={password}
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "new-password-error" : undefined}
          onChange={(e) => onPasswordChange(e.target.value)}
        />
        {errors.password && (
          <FieldError id="new-password-error">{errors.password}</FieldError>
        )}
        <PasswordStrength password={password} />
      </Field>

      <Field data-invalid={!!errors.confirmPassword} className="gap-1.5">
        <FieldLabel htmlFor="new-password-confirm">Confirm password</FieldLabel>
        <PasswordInput
          id="new-password-confirm"
          name="confirmPassword"
          autoComplete="new-password"
          required
          disabled={disabled}
          value={confirmPassword}
          aria-invalid={!!errors.confirmPassword}
          aria-describedby={
            errors.confirmPassword ? "new-password-confirm-error" : undefined
          }
          onChange={(e) => onConfirmPasswordChange(e.target.value)}
        />
        {errors.confirmPassword && (
          <FieldError id="new-password-confirm-error">
            {errors.confirmPassword}
          </FieldError>
        )}
      </Field>
    </>
  );
}
