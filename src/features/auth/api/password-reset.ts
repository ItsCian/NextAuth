import { authClient } from "@/lib/auth/client";

// Better Auth checks the code again on reset, so the "token" carries both values.
export const passwordReset = {
  async onRequestCode(email: string) {
    const { error } = await authClient.emailOtp.requestPasswordReset({ email });
    if (error) throw new Error(error.message ?? "Unable to send the code.");
  },

  async onVerifyCode(email: string, otp: string) {
    const { error } = await authClient.emailOtp.checkVerificationOtp({
      email,
      otp,
      type: "forget-password",
    });
    if (error) throw new Error(error.message ?? "Invalid or expired code.");
    return JSON.stringify({ email, otp });
  },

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
