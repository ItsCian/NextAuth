"use client";

import {
  type ComponentProps,
  type FormEvent,
  useLayoutEffect,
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
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { OtpVerificationForm } from "@/features/auth/components/forms/otp-verification-form";
import { AuthCard } from "@/features/auth/components/parts/auth-card";
import {
  FormAlert,
  FormHeader,
} from "@/features/auth/components/parts/form-parts";
import { PasswordInput } from "@/features/auth/components/parts/password-input";
import { PasswordStrength } from "@/features/auth/components/parts/password-strength";
import {
  SocialButtons,
  type SocialProvider,
} from "@/features/auth/components/parts/social-buttons";
import { cn } from "@/lib/utils";

interface SignupFormProps extends Omit<ComponentProps<"div">, "children"> {
  /** Create the account and send the verification code. Throw to show an error. */
  onRegister: (data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => Promise<void>;
  /** Check the emailed code, which finishes signing up. */
  onVerify: (code: string) => Promise<void>;
  /** Send a new code. Shows a "Resend" button when given. */
  onResend?: () => Promise<void>;
  /** Start a social login. Shows the social buttons when given. */
  onSocialLogin?: (provider: SocialProvider) => void;
  /** Target of the "Log in" link, to carry a redirect along. */
  loginHref?: string;
}

type FieldName =
  | "firstName"
  | "lastName"
  | "email"
  | "password"
  | "confirmPassword";
type Errors = Partial<Record<FieldName | "form", string>>;

/** Loose email check, to catch typos. The server does the real check. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Checks the signup fields before anything is sent.
 *
 * @returns A message per invalid field, in on-screen order so the first key
 *   is the field to focus. Empty when everything is valid.
 */
function validate(values: Record<FieldName, string>) {
  const { firstName, lastName, email, password, confirmPassword } = values;
  const errors: Errors = {};

  if (!firstName.trim()) errors.firstName = "First name is required.";
  if (!lastName.trim()) errors.lastName = "Last name is required.";

  if (!email.trim()) errors.email = "Email is required.";
  else if (!EMAIL.test(email.trim()))
    errors.email = "Enter a valid email address.";

  if (!password) errors.password = "Password is required.";
  else if (password.length < 8) errors.password = "Use at least 8 characters.";

  if (!confirmPassword)
    errors.confirmPassword = "Please confirm your password.";
  else if (password !== confirmPassword)
    errors.confirmPassword = "Passwords do not match.";

  return errors;
}

/**
 * The signup screen: name, email and password, then the emailed code to
 * verify the address, both inside one card.
 */
export function SignupForm({
  onRegister,
  onVerify,
  onResend,
  onSocialLogin,
  loginHref = "/login",
  ...props
}: SignupFormProps) {
  const [step, setStep] = useState<"signup" | "otp">("signup");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [height, setHeight] = useState<number>();

  const signupRef = useRef<HTMLDivElement>(null);
  const otpRef = useRef<HTMLDivElement>(null);
  const isOtp = step === "otp";

  useLayoutEffect(() => {
    const panel = isOtp ? otpRef.current : signupRef.current;
    if (!panel) return;

    const update = () => setHeight(panel.offsetHeight);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [isOtp]);

  function clearError(name: FieldName) {
    setErrors((current) => ({
      ...current,
      [name]: undefined,
      form: undefined,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;

    const next = validate({
      firstName,
      lastName,
      email,
      password,
      confirmPassword,
    });
    setErrors(next);

    const firstInvalid = Object.keys(next)[0];
    if (firstInvalid) {
      form.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setIsLoading(true);
    try {
      await onRegister({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
      });
      setAttempt((n) => n + 1); // fresh OTP form: empty code, new timer
      setStep("otp");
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

  const hasFieldErrors = Object.entries(errors).some(
    ([key, message]) => key !== "form" && message,
  );
  const alertMessage =
    errors.form ??
    (hasFieldErrors ? "Please fix the fields marked in red." : null);

  return (
    <AuthCard {...props}>
      <div
        className="overflow-clip transition-[height] duration-300 ease-in-out motion-reduce:transition-none"
        style={{ height }}
      >
        <div
          className={cn(
            "flex w-[200%] items-start transition-transform duration-500 ease-in-out motion-reduce:transition-none",
            isOtp && "-translate-x-1/2",
          )}
        >
          {/* inert keeps the off-screen panel out of tab order and screen readers */}
          <div ref={signupRef} inert={isOtp} className="w-1/2 p-6 md:p-8">
            {/* noValidate turns off the browser's own popups */}
            <form noValidate onSubmit={handleSubmit}>
              <FieldGroup className="gap-4">
                <FormHeader
                  title="Create an account"
                  description="Enter your details below to get started."
                />

                <FormAlert
                  title={errors.form ? "Sign up failed" : "Check your details"}
                  message={alertMessage}
                />

                <div className="grid grid-cols-2 gap-3">
                  <Field data-invalid={!!errors.firstName} className="gap-1.5">
                    <FieldLabel htmlFor="first-name">First name</FieldLabel>
                    <Input
                      id="first-name"
                      name="firstName"
                      autoComplete="given-name"
                      placeholder="Jane"
                      required
                      disabled={isLoading}
                      value={firstName}
                      aria-invalid={!!errors.firstName}
                      aria-describedby={
                        errors.firstName ? "first-name-error" : undefined
                      }
                      onChange={(e) => {
                        setFirstName(e.target.value);
                        clearError("firstName");
                      }}
                    />
                    {errors.firstName && (
                      <FieldError id="first-name-error">
                        {errors.firstName}
                      </FieldError>
                    )}
                  </Field>
                  <Field data-invalid={!!errors.lastName} className="gap-1.5">
                    <FieldLabel htmlFor="last-name">Last name</FieldLabel>
                    <Input
                      id="last-name"
                      name="lastName"
                      autoComplete="family-name"
                      placeholder="Doe"
                      required
                      disabled={isLoading}
                      value={lastName}
                      aria-invalid={!!errors.lastName}
                      aria-describedby={
                        errors.lastName ? "last-name-error" : undefined
                      }
                      onChange={(e) => {
                        setLastName(e.target.value);
                        clearError("lastName");
                      }}
                    />
                    {errors.lastName && (
                      <FieldError id="last-name-error">
                        {errors.lastName}
                      </FieldError>
                    )}
                  </Field>
                </div>

                <Field data-invalid={!!errors.email} className="gap-1.5">
                  <FieldLabel htmlFor="signup-email">Email</FieldLabel>
                  <Input
                    id="signup-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="m@example.com"
                    required
                    disabled={isLoading}
                    value={email}
                    aria-invalid={!!errors.email}
                    aria-describedby={
                      errors.email ? "signup-email-error" : undefined
                    }
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearError("email");
                    }}
                  />
                  {errors.email && (
                    <FieldError id="signup-email-error">
                      {errors.email}
                    </FieldError>
                  )}
                </Field>

                <Field data-invalid={!!errors.password} className="gap-1.5">
                  <FieldLabel htmlFor="signup-password">Password</FieldLabel>
                  <PasswordInput
                    id="signup-password"
                    name="password"
                    autoComplete="new-password"
                    required
                    disabled={isLoading}
                    aria-invalid={!!errors.password}
                    aria-describedby={
                      errors.password
                        ? "password-error signup-password-help"
                        : "signup-password-help"
                    }
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearError("password");
                      clearError("confirmPassword");
                    }}
                  />
                  {errors.password && (
                    <FieldError id="password-error">
                      {errors.password}
                    </FieldError>
                  )}
                  <PasswordStrength
                    id="signup-password-help"
                    password={password}
                  />
                </Field>

                <Field
                  data-invalid={!!errors.confirmPassword}
                  className="gap-1.5"
                >
                  <FieldLabel htmlFor="confirm-password">
                    Confirm password
                  </FieldLabel>
                  <PasswordInput
                    id="confirm-password"
                    name="confirmPassword"
                    autoComplete="new-password"
                    required
                    disabled={isLoading}
                    aria-invalid={!!errors.confirmPassword}
                    aria-describedby={
                      errors.confirmPassword ? "confirm-error" : undefined
                    }
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      clearError("confirmPassword");
                    }}
                  />
                  {errors.confirmPassword && (
                    <FieldError id="confirm-error">
                      {errors.confirmPassword}
                    </FieldError>
                  )}
                </Field>

                <Field>
                  <Button type="submit" disabled={isLoading}>
                    {isLoading && <Spinner />}
                    {isLoading ? "Creating account..." : "Create account"}
                  </Button>
                </Field>

                {onSocialLogin && (
                  <SocialButtons
                    onSelect={onSocialLogin}
                    disabled={isLoading}
                  />
                )}

                <FieldDescription className="text-center">
                  Already have an account? <a href={loginHref}>Log in</a>
                </FieldDescription>
              </FieldGroup>
            </form>
          </div>

          <div ref={otpRef} inert={!isOtp} className="w-1/2 p-6 md:p-8">
            <OtpVerificationForm
              key={attempt}
              active={isOtp}
              description={`We sent a 6-digit code to ${email}.`}
              onVerify={onVerify}
              onResend={onResend}
              onBack={() => setStep("signup")}
            />
          </div>
        </div>
      </div>
    </AuthCard>
  );
}
