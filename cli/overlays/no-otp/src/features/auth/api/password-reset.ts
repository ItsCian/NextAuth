import { authClient } from "@/lib/auth/client";

/** Page the emailed reset link opens, with the token in `?token=`. */
export const RESET_PASSWORD_PATH = "/reset-password";

/**
 * Password reset by email link, shaped as the callbacks the reset forms
 * expect. Each one throws an `Error` with a message to show the user.
 */
export const passwordReset = {
  /**
   * Emails a reset link to the address. Resolves even when no account uses
   * it, so the form can't be used to find out who has an account.
   */
  async onRequestLink(email: string) {
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: RESET_PASSWORD_PATH,
    });
    if (error) throw new Error(error.message ?? "Unable to send the link.");
  },

  /**
   * Sets the new password.
   *
   * @param token - The token from the reset link.
   */
  async onResetPassword(token: string, password: string) {
    const { error } = await authClient.resetPassword({
      token,
      newPassword: password,
    });
    if (error)
      throw new Error(error.message ?? "Unable to reset the password.");
  },
};

/** Password change for the signed-in user. */
export const passwordChange = {
  /**
   * Replaces the password after checking the current one, and signs out the
   * user's other sessions.
   */
  async onChangePassword(currentPassword: string, newPassword: string) {
    const { error } = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    });
    if (error)
      throw new Error(error.message ?? "Unable to change the password.");
  },
};
