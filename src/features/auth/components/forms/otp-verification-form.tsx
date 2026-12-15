"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import { cn } from "@/lib/utils";

/** One name per code box, used as React keys. Its length sets the code length. */
const SLOTS = ["first", "second", "third", "fourth", "fifth", "sixth"];
const CODE_LENGTH = SLOTS.length;
/** Seconds to wait before another code can be sent. */
const RESEND_DELAY = 30;

interface OtpVerificationFormProps {
  title?: string;
  description?: string;
  /** Label above the code boxes. */
  label?: string;
  /**
   * Submit as soon as the last digit is typed. Turn off when `children`
   * holds an option the user should set first.
   * @default true
   */
  autoSubmit?: boolean;
  /** Extra fields shown between the code and the buttons. */
  children?: ReactNode;
  /** Check the full code. Throw an `Error` to show its message. */
  onVerify: (code: string) => Promise<void>;
  /** Send a new code. Shows a "Resend" button, with a cooldown, when given. */
  onResend?: () => Promise<void>;
  /** Shows a "Back" button when given. */
  onBack?: () => void;
  /** Focus the input when this becomes true. */
  active?: boolean;
  className?: string;
}

/**
 * Six-digit code entry, with resend and back buttons. Shared by email
 * verification, password reset and two-factor.
 */
export function OtpVerificationForm({
  title = "Verify your email",
  description = "Enter the 6-digit code we sent to your email.",
  label = "Verification code",
  autoSubmit = true,
  children,
  onVerify,
  onResend,
  onBack,
  active = true,
  className,
}: OtpVerificationFormProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "verifying" | "resending">(
    "idle",
  );
  const [cooldown, setCooldown] = useState(RESEND_DELAY);
  const busy = status !== "idle";

  useEffect(() => {
    // preventScroll stops the browser from shifting a sliding container.
    if (active && !busy) inputRef.current?.focus({ preventScroll: true });
  }, [active, busy]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function verify(value: string) {
    if (busy) return;
    setError(null);
    setFieldError(null);
    setNotice(null);
    setStatus("verifying");

    try {
      await onVerify(value);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid code. Please try again.",
      );
      setFieldError("Check the code and try again.");
      setCode("");
    } finally {
      setStatus("idle");
    }
  }

  async function resend() {
    if (!onResend || busy) return;
    setError(null);
    setFieldError(null);
    setNotice(null);
    setStatus("resending");

    try {
      await onResend();
      setCode("");
      setCooldown(RESEND_DELAY);
      setNotice("A new code is on its way.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to resend the code.",
      );
    } finally {
      setStatus("idle");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.length === CODE_LENGTH) {
      void verify(code);
      return;
    }
    setError(null);
    setFieldError(
      code ? "Enter all 6 digits." : "Verification code is required.",
    );
    inputRef.current?.focus({ preventScroll: true });
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className={cn("w-full", className)}
    >
      <FieldGroup className="gap-4">
        <FormHeader title={title} description={description} />

        <FormAlert
          title={error ? "Verification failed" : "Check your details"}
          message={
            error ?? (fieldError ? "Please fix the field marked in red." : null)
          }
        />

        <Field data-invalid={!!fieldError} className="items-center gap-1.5">
          <FieldLabel htmlFor={id} className="justify-center">
            {label}
          </FieldLabel>
          <InputOTP
            ref={inputRef}
            id={id}
            maxLength={CODE_LENGTH}
            pattern={REGEXP_ONLY_DIGITS}
            value={code}
            onChange={(value) => {
              setCode(value);
              if (value) {
                setError(null);
                setFieldError(null);
              }
            }}
            onComplete={autoSubmit ? verify : undefined}
            disabled={busy}
            aria-invalid={!!fieldError}
            aria-describedby={fieldError ? `${id}-error` : undefined}
            containerClassName="justify-center"
          >
            <InputOTPGroup>
              {SLOTS.map((slot, index) => (
                <InputOTPSlot
                  key={slot}
                  index={index}
                  aria-invalid={!!fieldError}
                  className="size-10"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
          {fieldError && (
            <FieldError id={`${id}-error`} className="text-center">
              {fieldError}
            </FieldError>
          )}
        </Field>

        {children}

        <Field>
          <Button type="submit" disabled={busy}>
            {status === "verifying" && <Spinner />}
            {status === "verifying" ? "Verifying..." : "Verify"}
          </Button>
          {onBack && (
            <Button
              type="button"
              variant="ghost"
              onClick={onBack}
              disabled={busy}
            >
              Back
            </Button>
          )}
        </Field>

        {onResend && (
          <FieldDescription className="text-center">
            Didn&apos;t get a code?{" "}
            <Button
              type="button"
              variant="link"
              className="h-auto p-0"
              onClick={resend}
              disabled={busy || cooldown > 0}
            >
              {status === "resending"
                ? "Sending..."
                : cooldown > 0
                  ? `Resend in ${cooldown}s`
                  : "Resend code"}
            </Button>
          </FieldDescription>
        )}

        <output className="block text-center text-sm text-muted-foreground empty:sr-only">
          {notice}
        </output>
      </FieldGroup>
    </form>
  );
}
