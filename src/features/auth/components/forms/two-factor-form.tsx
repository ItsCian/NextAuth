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
import { OtpVerificationForm } from "@/features/auth/components/forms/otp-verification-form";
import { AuthCard } from "@/features/auth/components/parts/auth-card";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import { StepSlider } from "@/features/auth/components/parts/step-slider";
import { TrustDeviceField } from "@/features/auth/components/parts/trust-device-field";

interface TwoFactorFormProps extends Omit<ComponentProps<"div">, "children"> {
  /** Check a code from the authenticator app and finish logging in. */
  onVerifyCode: (code: string, trustDevice: boolean) => Promise<void>;
  /** Check a backup code and finish logging in. */
  onVerifyBackupCode: (code: string, trustDevice: boolean) => Promise<void>;
}

/** Index of each step in the slider. */
const STEPS = { code: 0, backup: 1 };

/**
 * The second step of logging in for accounts with two-factor authentication.
 * Asks for a code from the authenticator app, with a backup code as the
 * fallback for a lost device. "Trust this device" is shared by both steps.
 */
export function TwoFactorForm({
  onVerifyCode,
  onVerifyBackupCode,
  ...props
}: TwoFactorFormProps) {
  const [step, setStep] = useState(STEPS.code);
  const [trustDevice, setTrustDevice] = useState(false);
  const [backupCode, setBackupCode] = useState("");
  const [errors, setErrors] = useState<{ code?: string; form?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  function showStep(next: number) {
    setErrors({});
    setStep(next);
  }

  async function handleBackupCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = backupCode.trim();
    if (!code) {
      setErrors({ code: "Backup code is required." });
      event.currentTarget
        .querySelector<HTMLInputElement>('[name="code"]')
        ?.focus();
      return;
    }

    setIsLoading(true);
    try {
      await onVerifyBackupCode(code, trustDevice);
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : "Invalid backup code.",
      });
      setBackupCode("");
    } finally {
      setIsLoading(false);
    }
  }

  const backToLogin = (
    <FieldDescription className="text-center">
      Not you? <a href="/login">Back to log in</a>
    </FieldDescription>
  );

  const codePanel = (
    <div className="flex flex-col gap-4">
      <OtpVerificationForm
        active={step === STEPS.code}
        title="Two-factor authentication"
        description="Enter the 6-digit code from your authenticator app."
        label="Authentication code"
        autoSubmit={false}
        onVerify={(code) => onVerifyCode(code, trustDevice)}
      >
        <TrustDeviceField
          id="trust-device-code"
          checked={trustDevice}
          onCheckedChange={setTrustDevice}
        />
      </OtpVerificationForm>
      <FieldDescription className="text-center">
        Lost your device?{" "}
        <Button
          type="button"
          variant="link"
          className="h-auto p-0"
          onClick={() => showStep(STEPS.backup)}
        >
          Use a backup code
        </Button>
      </FieldDescription>
      {backToLogin}
    </div>
  );

  const backupPanel = (
    <form noValidate method="post" onSubmit={handleBackupCode}>
      <FieldGroup className="gap-4">
        <FormHeader
          title="Use a backup code"
          description="Enter one of the backup codes you saved when you turned on two-factor authentication. Each code works once."
        />

        <FormAlert
          title={errors.form ? "Verification failed" : "Check your details"}
          message={
            errors.form ??
            (errors.code ? "Please fix the field marked in red." : null)
          }
        />

        <Field data-invalid={!!errors.code} className="gap-1.5">
          <FieldLabel htmlFor="backup-code">Backup code</FieldLabel>
          <Input
            id="backup-code"
            name="code"
            autoComplete="one-time-code"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="abcde-12345"
            className="font-mono"
            required
            disabled={isLoading}
            value={backupCode}
            aria-invalid={!!errors.code}
            aria-describedby={errors.code ? "backup-code-error" : undefined}
            onChange={(e) => {
              setBackupCode(e.target.value);
              setErrors({});
            }}
          />
          {errors.code && (
            <FieldError id="backup-code-error">{errors.code}</FieldError>
          )}
        </Field>

        <TrustDeviceField
          id="trust-device-backup"
          checked={trustDevice}
          onCheckedChange={setTrustDevice}
          disabled={isLoading}
        />

        <Field>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Spinner />}
            {isLoading ? "Verifying..." : "Verify"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => showStep(STEPS.code)}
            disabled={isLoading}
          >
            Use authenticator app
          </Button>
        </Field>

        {backToLogin}
      </FieldGroup>
    </form>
  );

  return (
    <AuthCard {...props}>
      <StepSlider
        step={step}
        panels={[
          { id: "code", content: codePanel },
          { id: "backup", content: backupPanel },
        ]}
      />
    </AuthCard>
  );
}
