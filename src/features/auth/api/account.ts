import { authClient, refreshAccountData } from "@/lib/auth/client";

/** An account signed in on this browser (Better Auth's multi-session plugin). */
export interface DeviceAccount {
  /** Session token. Identifies the account when switching to it. */
  token: string;
  name: string;
  email: string;
  image?: string | null;
}

/**
 * Every account signed in on this browser, the active one included.
 * Returns an empty list if the request fails, so the menu still opens.
 */
export async function listDeviceAccounts(): Promise<DeviceAccount[]> {
  const { data } = await authClient.multiSession.listDeviceSessions();
  return (data ?? []).map(({ session, user }) => ({
    token: session.token,
    name: user.name,
    email: user.email,
    image: user.image,
  }));
}

/**
 * Makes another signed-in account the active one. The client session
 * refreshes by itself, and the previous account's cached data (see
 * `refreshAccountData`) is cleared at once. Server-rendered pages need `router.refresh()`.
 *
 * @param token - The session token of the account to switch to.
 */
export async function switchAccount(token: string) {
  const { error } = await authClient.multiSession.setActive({
    sessionToken: token,
  });
  if (error) throw new Error(error.message ?? "Unable to switch account.");
  // Cleared before the session updates, so no frame shows the old account's data.
  refreshAccountData();
}

/**
 * Logs out of the active account only. If another account is signed in on
 * this browser, it becomes the active one; otherwise the browser is fully
 * signed out.
 *
 * @returns `"switched"` when another account took over, `"signed-out"` when
 *   none is left and the user should go to the login page.
 */
export async function logOut(): Promise<"switched" | "signed-out"> {
  const { data: current } = await authClient.getSession();
  const accounts = await listDeviceAccounts();
  const next = accounts.find(
    (account) => account.token !== current?.session.token,
  );

  if (current && next) {
    // Switch first, so revoking the old session never leaves the user with none.
    await switchAccount(next.token);
    await authClient.multiSession.revoke({
      sessionToken: current.session.token,
    });
    return "switched";
  }

  await authClient.signOut();
  return "signed-out";
}

/**
 * Profile changes for the signed-in user. Each throws an `Error` with a
 * message ready to show in the form.
 */
export const profileSettings = {
  /**
   * Changes the display name. The session refreshes by itself, so the
   * avatar menu shows the new name at once.
   *
   * @param name - The new name, already trimmed.
   */
  async onUpdateName(name: string) {
    const { error } = await authClient.updateUser({ name });
    if (error) throw new Error(error.message ?? "Unable to save your name.");
  },
};
