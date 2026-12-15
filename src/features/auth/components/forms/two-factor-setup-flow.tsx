"use client";

import { Download, ShieldCheck, ShieldOff } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import type { TwoFactorSetup } from "@/features/auth/api/two-factor";
import { OtpVerificationForm } from "@/features/auth/components/forms/otp-verification-form";
import { CopyButton } from "@/features/auth/components/parts/copy-button";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import { PasswordInput } from "@/features/auth/components/parts/password-input";
import { StepSlider } from "@/features/auth/components/parts/step-slider";

export interface TwoFactorSetupFlowProps {
  /** Whether 2FA is on when the flow first renders. The flow tracks changes itself after that. */
  enabled: boolean;
  /** Check the password and start setup. 2FA stays off until `onConfirm` succeeds. */
  onEnable: (password: string) => Promise<TwoFactorSetup>;
  /** Check the first code from the authenticator app, which turns 2FA on. */
  onConfirm: (code: string) => Promise<void>;
  /** Check the password and turn 2FA off. */
  onDisable: (password: string) => Promise<void>;
  /** Check the password and replace every backup code. */
  onRegenerateBackupCodes: (password: string) => Promise<string[]>;
  /** The signed-in user's email, so password managers fill the right password. */
  email?: string;
}

/** What the password step is confirming. */
type Intent = "enable" | "disable" | "regenerate";

/** Index of each step in the slider. */
const STEPS = { status: 0, password: 1, scan: 2, verify: 3, codes: 4 };

/** Width and height of the setup QR code, in CSS pixels. */
const QR_SIZE = 176;

/** Title, description and button text of the password step for each intent. */
const PASSWORD_COPY: Record<
  Intent,
  { title: string; description: string; submit: string; busy: string }
> = {
  enable: {
    title: "Confirm it's you",
    description: "Enter your password to set up two-factor authentication.",
    submit: "Continue",
    busy: "Checking...",
  },
  disable: {
    title: "Turn off two-factor authentication",
    description:
      "Enter your password. After this, only your password will protect your account.",
    submit: "Turn off",
    busy: "Turning off...",
  },
  regenerate: {
    title: "Create new backup codes",
    description:
      "Enter your password. Your current backup codes will stop working.",
    submit: "Create new codes",
    busy: "Creating...",
  },
};

/**
 * Splits a base32 secret into groups of four, so it is easier to read and
 * type into an authenticator app.
 *
 * @example formatSecret("JBSWY3DPEHPK3PXP") // "JBSW Y3DP EHPK 3PXP"
 */
function formatSecret(secret: string) {
  return secret.match(/.{1,4}/g)?.join(" ") ?? secret;
}

/**
 * Saves the backup codes as a text file, for users who want a copy outside
 * the clipboard.
 *
 * @param codes - The backup codes, one per line in the file.
 */
function downloadCodes(codes: string[]) {
  const text = [
    "Backup codes for two-factor authentication.",
    "Each code can be used once.",
    "",
    ...codes,
    "",
  ].join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "backup-codes.txt";
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Two-factor authentication settings in one sliding panel:
 * turn on (password → scan QR code → confirm code → save backup codes),
 * turn off, and replace backup codes. Each change asks for the password.
 */
export function TwoFactorSetupFlow({
  enabled: initiallyEnabled,
  onEnable,
  onConfirm,
  onDisable,
  onRegenerateBackupCodes,
  email,
}: TwoFactorSetupFlowProps) {
  const [step, setStep] = useState(STEPS.status);
  // Tracked here, not read from props: the session refreshes partway through
  // setup, and the flow must not jump back while the user saves their codes.
  const [enabled, setEnabled] = useState(initiallyEnabled);
  const [intent, setIntent] = useState<Intent>("enable");
  const [password, setPassword] = useState("");
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ password?: string; form?: string }>(
    {},
  );
  const [isLoading, setIsLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);

  /** Opens the password step for the given action. */
  function askPassword(next: Intent) {
    setIntent(next);
    setPassword("");
    setErrors({});
    setStep(STEPS.password);
  }

  /** Returns to the status step and forgets every secret held in state. */
  function finish() {
    setPassword("");
    setSetup(null);
    setBackupCodes([]);
    setErrors({});
    setStep(STEPS.status);
  }

  async function handlePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password) {
      setErrors({ password: "Password is required." });
      event.currentTarget
        .querySelector<HTMLInputElement>('[name="password"]')
        ?.focus();
      return;
    }

    setIsLoading(true);
    try {
      if (intent === "enable") {
        const details = await onEnable(password);
        setSetup(details);
        setBackupCodes(details.backupCodes);
        setStep(STEPS.scan);
      } else if (intent === "regenerate") {
        setBackupCodes(await onRegenerateBackupCodes(password));
        setStep(STEPS.codes);
      } else {
        await onDisable(password);
        setEnabled(false);
        finish();
        return;
      }
      setPassword("");
      setErrors({});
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

  const copy = PASSWORD_COPY[intent];

  const statusPanel = (
    <FieldGroup className="items-center gap-4">
      {enabled ? (
        <ShieldCheck aria-hidden="true" className="size-10 text-green-600" />
      ) : (
        <ShieldOff
          aria-hidden="true"
          className="size-10 text-muted-foreground"
        />
      )}
      <FormHeader
        title="Two-factor authentication"
        description={
          enabled
            ? "On. Logging in with your password also needs a code from your authenticator app."
            : "Off. Add a second step to logging in with a code from an authenticator app."
        }
      />
      {enabled ? (
        <Field>
          <Button
            type="button"
            variant="outline"
            onClick={() => askPassword("regenerate")}
          >
            Create new backup codes
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => askPassword("disable")}
          >
            Turn off
          </Button>
        </Field>
      ) : (
        <Field>
          <Button type="button" onClick={() => askPassword("enable")}>
            Turn on
          </Button>
        </Field>
      )}
    </FieldGroup>
  );

  const passwordPanel = (
    <form noValidate method="post" onSubmit={handlePassword}>
      {/* Lets password managers fill the password for the right account */}
      {email && (
        <input
          type="email"
          autoComplete="username"
          value={email}
          readOnly
          hidden
        />
      )}
      <FieldGroup className="gap-4">
        <FormHeader title={copy.title} description={copy.description} />

        {step === STEPS.password && (
          <FormAlert
            title={errors.form ? "Something went wrong" : "Check your details"}
            message={
              errors.form ??
              (errors.password ? "Please fix the field marked in red." : null)
            }
          />
        )}

        <Field data-invalid={!!errors.password} className="gap-1.5">
          <FieldLabel htmlFor="two-factor-password">Password</FieldLabel>
          <PasswordInput
            id="two-factor-password"
            name="password"
            autoComplete="current-password"
            required
            disabled={isLoading}
            value={password}
            aria-invalid={!!errors.password}
            aria-describedby={
              errors.password ? "two-factor-password-error" : undefined
            }
            onChange={(e) => {
              setPassword(e.target.value);
              setErrors({});
            }}
          />
          {errors.password && (
            <FieldError id="two-factor-password-error">
              {errors.password}
            </FieldError>
          )}
        </Field>

        <Field>
          <Button
            type="submit"
            variant={intent === "disable" ? "destructive" : "default"}
            disabled={isLoading}
          >
            {isLoading && <Spinner />}
            {isLoading ? copy.busy : copy.submit}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={finish}
            disabled={isLoading}
          >
            Cancel
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );

  const scanPanel = (
    <FieldGroup className="gap-4">
      <FormHeader
        title="Scan with your authenticator app"
        description="In an app like 1Password, Google Authenticator or Authy, add a new account and scan this QR code."
      />

      {/* White in both themes: many scanners can't read a light-on-dark code */}
      <div className="mx-auto rounded-lg border bg-white p-3">
        {setup && (
          <QRCodeSVG
            value={setup.totpURI}
            size={QR_SIZE}
            level="M"
            title="QR code for your authenticator app"
          />
        )}
      </div>

      <FieldDescription className="text-center">
        On this phone?{" "}
        <a href={setup?.totpURI}>Open in your authenticator app</a>
      </FieldDescription>

      {/* The key is the fallback when the camera can't be used */}
      <details className="group rounded-md border px-3 py-2 text-sm">
        <summary className="cursor-pointer font-medium select-none">
          Can&apos;t scan? Enter a setup key
        </summary>
        <div className="flex flex-col gap-2 pt-3">
          <code className="rounded-md bg-muted px-3 py-2 text-center font-mono tracking-wider break-all select-all">
            {setup ? formatSecret(setup.secret) : ""}
          </code>
          <CopyButton value={setup?.secret ?? ""} label="Copy setup key" />
        </div>
      </details>

      <Field>
        <Button
          type="button"
          onClick={() => {
            setAttempt((n) => n + 1); // fresh, empty code form
            setStep(STEPS.verify);
          }}
        >
          Continue
        </Button>
        <Button type="button" variant="ghost" onClick={finish}>
          Cancel
        </Button>
      </Field>
    </FieldGroup>
  );

  const verifyPanel = (
    <OtpVerificationForm
      key={attempt}
      active={step === STEPS.verify}
      title="Enter the code from your app"
      description="Type the 6-digit code your authenticator app now shows for this account."
      label="Authentication code"
      onVerify={async (code) => {
        await onConfirm(code);
        setEnabled(true);
        setStep(STEPS.codes);
      }}
      onBack={() => setStep(STEPS.scan)}
    />
  );

  const codesPanel = (
    <FieldGroup className="gap-4">
      <FormHeader
        title="Save your backup codes"
        description="If you lose your device, log in with one of these codes. Each one works once, and you won't see them again."
      />

      <ul
        aria-label="Backup codes"
        className="grid grid-cols-2 gap-2 rounded-md border bg-muted p-3 text-center font-mono text-sm"
      >
        {backupCodes.map((code) => (
          <li key={code} className="select-all">
            {code}
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-2 gap-2">
        <CopyButton value={backupCodes.join("\n")} label="Copy" />
        <Button
          type="button"
          variant="outline"
          onClick={() => downloadCodes(backupCodes)}
        >
          <Download aria-hidden="true" />
          Download
        </Button>
      </div>

      <Field>
        <Button type="button" onClick={finish}>
          I&apos;ve saved my codes
        </Button>
      </Field>
    </FieldGroup>
  );

  return (
    <StepSlider
      step={step}
      panels={[
        { id: "status", content: statusPanel },
        { id: "password", content: passwordPanel },
        { id: "scan", content: scanPanel },
        { id: "verify", content: verifyPanel },
        { id: "codes", content: codesPanel },
      ]}
    />
  );
}
