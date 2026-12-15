import { authClient } from "@/lib/auth/client";

/**
 * What the user needs to add their account to an authenticator app,
 * returned when two-factor authentication is first turned on.
 */
export interface TwoFactorSetup {
  /** `otpauth://` URI. Opening it on a phone adds the account to an authenticator app. */
  totpURI: string;
  /** The base32 secret inside `totpURI`, for typing into an app by hand. */
  secret: string;
  /** One-time recovery codes. Shown once: the server only keeps them encrypted. */
  backupCodes: string[];
}

/**
 * Settings actions for a signed-in user: turn two-factor authentication on or
 * off and replace backup codes. Each one throws an `Error` with a message
 * ready to show in the form.
 */
export const twoFactorSettings = {
  /**
   * Starts setup. 2FA is not active until {@link twoFactorSettings.onConfirm}
   * succeeds, so a user who abandons setup is never locked out.
   *
   * @param password - The user's current password.
   * @returns The authenticator setup details and a fresh set of backup codes.
   */
  async onEnable(password: string): Promise<TwoFactorSetup> {
    const { data, error } = await authClient.twoFactor.enable({
      password,
      method: "totp",
    });
    if (error) throw new Error(error.message ?? "Unable to start setup.");
    if (data.method !== "totp") throw new Error("Unable to start setup.");

    return {
      totpURI: data.totpURI,
      secret: new URL(data.totpURI).searchParams.get("secret") ?? "",
      backupCodes: data.backupCodes,
    };
  },

  /**
   * Finishes setup by checking a code from the authenticator app. On success
   * the server turns 2FA on and the session is refreshed.
   *
   * @param code - The 6-digit code the app shows.
   */
  async onConfirm(code: string) {
    const { error } = await authClient.twoFactor.verifyTotp({ code });
    if (error) throw new Error(error.message ?? "Invalid code.");
  },

  /**
   * Turns 2FA off, deletes the stored secret and backup codes, and forgets
   * this device if it was trusted.
   *
   * @param password - The user's current password.
   */
  async onDisable(password: string) {
    const { error } = await authClient.twoFactor.disable({ password });
    if (error)
      throw new Error(
        error.message ?? "Unable to turn off two-factor authentication.",
      );
  },

  /**
   * Replaces every backup code. The old codes stop working at once.
   *
   * @param password - The user's current password.
   * @returns The new backup codes.
   */
  async onRegenerateBackupCodes(password: string): Promise<string[]> {
    const { data, error } = await authClient.twoFactor.generateBackupCodes({
      password,
    });
    if (error)
      throw new Error(error.message ?? "Unable to create new backup codes.");
    return data.backupCodes;
  },
};

/**
 * Turns a failed login-challenge response into an `Error` the form can show.
 * The two-factor cookie lasts 10 minutes; once it is gone, no code can work,
 * so the user is told to start again instead of seeing "Invalid code".
 *
 * @param error - The error object from the auth client.
 * @param fallback - Message used when the server sent none.
 */
function challengeError(
  error: { code?: string; message?: string },
  fallback: string,
) {
  if (error.code === "INVALID_TWO_FACTOR_COOKIE")
    return new Error("Your login has expired. Go back and log in again.");
  return new Error(error.message ?? fallback);
}

/**
 * The second step of logging in, after the password was accepted.
 * Both calls rely on the short-lived two-factor cookie that sign-in set,
 * and on success they set the real session cookie.
 */
export const twoFactorChallenge = {
  /**
   * Completes login with a code from the authenticator app.
   *
   * @param code - The 6-digit code the app shows.
   * @param trustDevice - Skip 2FA on this browser for the next 30 days.
   */
  async onVerifyCode(code: string, trustDevice: boolean) {
    const { error } = await authClient.twoFactor.verifyTotp({
      code,
      trustDevice,
    });
    if (error) throw challengeError(error, "Invalid code.");
  },

  /**
   * Completes login with a backup code. The code is used up.
   *
   * @param code - A backup code, such as `abcde-12345`.
   * @param trustDevice - Skip 2FA on this browser for the next 30 days.
   */
  async onVerifyBackupCode(code: string, trustDevice: boolean) {
    const { error } = await authClient.twoFactor.verifyBackupCode({
      code,
      trustDevice,
    });
    if (error) throw challengeError(error, "Invalid backup code.");
  },
};
