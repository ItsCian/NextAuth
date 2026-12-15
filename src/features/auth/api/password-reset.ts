import { authClient } from "@/lib/auth/client";

/**
 * Password reset by email code, shaped as the callbacks the reset form
 * expects. Each one throws an `Error` with a message to show the user.
 */
export const passwordReset = {
  /** Emails a reset code to the address. */
  async onRequestCode(email: string) {
    const { error } = await authClient.emailOtp.requestPasswordReset({ email });
    if (error) throw new Error(error.message ?? "Unable to send the code.");
  },

  /**
   * Checks the code before asking for a new password.
   *
   * @returns A token for {@link passwordReset.onResetPassword}. Better Auth
   *   checks the code again on reset, so the token carries the email and code.
   */
  async onVerifyCode(email: string, otp: string) {
    const { error } = await authClient.emailOtp.checkVerificationOtp({
      email,
      otp,
      type: "forget-password",
    });
    if (error) throw new Error(error.message ?? "Invalid or expired code.");
    return JSON.stringify({ email, otp });
  },

  /**
   * Sets the new password.
   *
   * @param token - The token returned by `onVerifyCode`.
   */
  async onResetPassword(token: string, password: string) {
    const { email, otp } = JSON.parse(token) as { email: string; otp: string };
    const { error } = await authClient.emailOtp.resetPassword({
      email,
      otp,
      password,
    });
    if (error)
      throw new Error(error.message ?? "Unable to reset the password.");
  },
};
