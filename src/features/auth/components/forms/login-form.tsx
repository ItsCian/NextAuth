"use client";

import { KeyRound } from "lucide-react";
import {
  type ComponentProps,
  type FormEvent,
  useEffect,
  useEffectEvent,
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
  /** Log in with email and password. Throw an `Error` to show its message. */
  onLogin: (data: { email: string; password: string }) => Promise<void>;
  /** Start a social login. Shows the social buttons when given. */
  onSocialLogin?: (provider: SocialProvider) => void;
  // #if passkey
  /**
   * Log in with a passkey. Shows a "Log in with a passkey" button and offers
   * saved passkeys in the email field's autofill list.
   *
   * @param options.autoFill - `true` for the quiet autofill request that waits
   *   in the background, `false` when the user pressed the button.
   * @returns `true` once logged in, `false` if the prompt was closed.
   */
  onPasskeyLogin?: (options: { autoFill: boolean }) => Promise<boolean>;
  // #endif
  /** Target of the "Sign up" link, to carry a redirect along. */
  signupHref?: string;
}

type Errors = { email?: string; password?: string; form?: string };

/**
 * The log in screen: email and password, plus other ways to log in when
 * their handlers are given.
 */
export function LoginForm({
  onLogin,
  onSocialLogin,
  // #if passkey
  onPasskeyLogin,
  // #endif
  signupHref = "/signup",
  ...props
}: LoginFormProps) {
  const [errors, setErrors] = useState<Errors>({});
  const [isLoading, setIsLoading] = useState(false);
  // #if passkey
  const [isPasskeyLoading, setIsPasskeyLoading] = useState(false);
  const busy = isLoading || isPasskeyLoading;
  // #else
  // const busy = isLoading;
  // #endif

  /** Shows the message of a failed login in the form's alert. */
  function showError(err: unknown) {
    setErrors({
      form:
        err instanceof Error
          ? err.message
          : "Unable to log in. Please try again.",
    });
  }

  // #if passkey
  /**
   * Arms passkey autofill: the browser lists saved passkeys under the email
   * field, and this request finishes once the user picks one.
   */
  const startPasskeyAutofill = useEffectEvent(() => {
    onPasskeyLogin?.({ autoFill: true }).catch(showError);
  });

  useEffect(() => {
    startPasskeyAutofill();
  }, []);

  /** Opens the browser's passkey prompt. Starting it cancels the autofill request. */
  async function handlePasskey() {
    if (!onPasskeyLogin) return;
    setErrors({});
    setIsPasskeyLoading(true);
    let loggedIn = false;
    try {
      loggedIn = await onPasskeyLogin({ autoFill: false });
    } catch (err) {
      showError(err);
    } finally {
      setIsPasskeyLoading(false);
    }
    // The prompt replaced the autofill request, so arm it again.
    if (!loggedIn) startPasskeyAutofill();
  }
  // #endif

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
      showError(err);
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
            description="Log in to your account"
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
              // #if passkey
              // "webauthn" lets the browser list saved passkeys here too
              autoComplete="username webauthn"
              // #else
              // autoComplete="username"
              // #endif
              placeholder="m@example.com"
              required
              disabled={busy}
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
              disabled={busy}
            />
            {errors.password && (
              <FieldError id="login-password-error">
                {errors.password}
              </FieldError>
            )}
          </Field>

          <Field>
            <Button type="submit" disabled={busy}>
              {isLoading && <Spinner />}
              {isLoading ? "Logging in..." : "Log in"}
            </Button>
            {/* #if passkey */}
            {onPasskeyLogin && (
              <Button
                type="button"
                variant="outline"
                onClick={handlePasskey}
                disabled={busy}
              >
                {isPasskeyLoading ? (
                  <Spinner />
                ) : (
                  <KeyRound aria-hidden="true" />
                )}
                {isPasskeyLoading
                  ? "Waiting for passkey..."
                  : "Log in with a passkey"}
              </Button>
            )}
            {/* #endif */}
          </Field>

          {onSocialLogin && (
            <SocialButtons onSelect={onSocialLogin} disabled={busy} />
          )}

          <FieldDescription className="text-center">
            Don&apos;t have an account? <a href={signupHref}>Sign up</a>
          </FieldDescription>
        </FieldGroup>
      </form>
    </AuthCard>
  );
}
