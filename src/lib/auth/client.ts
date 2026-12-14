import { passkeyClient } from "@better-auth/passkey/client";
import {
  adminClient,
  emailOTPClient,
  lastLoginMethodClient,
  multiSessionClient,
  organizationClient,
  twoFactorClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  plugins: [
    emailOTPClient(),
    twoFactorClient(),
    passkeyClient(),
    adminClient(),
    organizationClient(),
    lastLoginMethodClient(),
    multiSessionClient(),
  ],
});
