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

/** The Better Auth client for the browser, with the same plugins as the server. */
export const authClient = createAuthClient({
  plugins: [
    // #if otp
    emailOTPClient(),
    // #endif
    // #if twofactor
    twoFactorClient(),
    // #endif
    // #if passkey
    passkeyClient(),
    // #endif
    adminClient(),
    // #if org
    organizationClient(),
    // #endif
    lastLoginMethodClient(),
    multiSessionClient(),
  ],
});

/**
 * The client's cached queries whose data belongs to one account, each with
 * the signal that makes it fetch again. Add a plugin's queries here when its
 * data is per account.
 */
const ACCOUNT_SCOPED_QUERIES: { query: string; signal: string }[] = [
  // #if org
  { query: "listOrganizations", signal: "$listOrg" },
  { query: "activeOrganization", signal: "$activeOrgSignal" },
  { query: "activeMember", signal: "$activeMemberSignal" },
  { query: "activeMemberRole", signal: "$activeMemberRoleSignal" },
  // #endif
  // #if passkey
  { query: "listPasskeys", signal: "$listPasskeys" },
  // #endif
];

/** A cached query's store, as far as resetting it is concerned. */
interface QueryStore {
  get(): { data: unknown; error: unknown; isPending: boolean };
  set(value: ReturnType<QueryStore["get"]>): void;
}

/**
 * Whether a value read from `authClient.$store.atoms` is a real store.
 * `authClient` is a proxy: a name that doesn't exist comes back as a
 * function rather than `undefined`, and `"name" in atoms` is always false,
 * so neither can be used to check.
 *
 * @param value - The value read from the atoms.
 */
function isStore(value: unknown): value is QueryStore {
  return typeof value === "object" && value !== null;
}

/**
 * Empties every account-scoped query and fetches it again. Call it when the
 * signed-in user changes: Better Auth only refreshes these after specific
 * requests, and switching account (multi-session), adding an account, or a
 * social login are not among them, so they would keep showing
 * the previous account's data.
 *
 * The data is emptied first so the UI shows a loading state, never the
 * previous account's data, while the new data loads.
 */
export function refreshAccountData() {
  const { atoms, notify } = authClient.$store;
  for (const { query, signal } of ACCOUNT_SCOPED_QUERIES) {
    const store: unknown = atoms[query];
    if (isStore(store))
      store.set({ ...store.get(), data: null, error: null, isPending: true });
    if (isStore(atoms[signal])) notify(signal);
  }
}
