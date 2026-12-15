import { authClient } from "@/lib/auth/client";

/** A passkey saved on the account, as the settings page lists it. */
export interface PasskeyItem {
  id: string;
  /** Owner of the passkey. */
  userId: string;
  /** Name the user gave it, such as "MacBook". */
  name?: string | null;
  createdAt: Date | string;
  /** True when a password manager syncs it across the user's devices. */
  backedUp: boolean;
}

/**
 * Error codes that mean the user (or the browser) stopped the passkey prompt.
 * Closing a prompt is a normal choice, so no error is shown for these.
 */
const CANCELLED = new Set([
  "AUTH_CANCELLED",
  "ERROR_CEREMONY_ABORTED",
  "REGISTRATION_CANCELLED",
]);

/**
 * Whether an auth client error only means the passkey prompt was closed.
 *
 * @param error - The error object from the auth client.
 */
function isCancelled(error: object) {
  return (
    "code" in error &&
    typeof error.code === "string" &&
    CANCELLED.has(error.code)
  );
}

/**
 * Whether this browser can use passkeys at all. Call it from an event or
 * effect: there is no `window` during server rendering.
 */
export function supportsPasskeys() {
  return typeof window !== "undefined" && "PublicKeyCredential" in window;
}

/**
 * A starting name for a new passkey, from the device it is created on.
 * Users can rename it afterwards.
 *
 * @example defaultPasskeyName() // "Mac" on a MacBook
 */
export function defaultPasskeyName() {
  const agent = navigator.userAgent;
  if (/iPhone/.test(agent)) return "iPhone";
  if (/iPad/.test(agent)) return "iPad";
  if (/Android/.test(agent)) return "Android";
  if (/Mac OS X/.test(agent)) return "Mac";
  if (/Windows/.test(agent)) return "Windows";
  if (/CrOS/.test(agent)) return "Chromebook";
  if (/Linux/.test(agent)) return "Linux";
  return "Passkey";
}

/**
 * Logging in with a passkey instead of an email and password.
 * Passkey logins skip the two-factor step: a passkey already proves both
 * "something you have" (the device) and "something you are or know"
 * (the fingerprint, face or screen lock that unlocks it).
 */
export const passkeyLogin = {
  /**
   * Asks the browser for a passkey and starts a session with it.
   *
   * @param autoFill - Wait quietly for the user to pick a passkey from the
   *   email field's autofill list, instead of opening a prompt now.
   * @returns `true` once logged in, `false` if the prompt was closed.
   * @throws An `Error` with a message to show when the passkey is refused.
   */
  async onPasskeyLogin({ autoFill = false } = {}): Promise<boolean> {
    // The browser only shows passkeys in autofill when it supports conditional UI.
    if (
      autoFill &&
      !(await PublicKeyCredential.isConditionalMediationAvailable?.())
    )
      return false;

    const { error } = await authClient.signIn.passkey({ autoFill });
    if (!error) return true;
    if (isCancelled(error)) return false;
    throw new Error(error.message ?? "Unable to log in with this passkey.");
  },
};

/**
 * Passkey management for the signed-in user. Each action throws an `Error`
 * with a message ready to show in the card.
 */
export const passkeySettings = {
  /**
   * Creates a passkey on this device and saves it to the account.
   *
   * @param name - Label shown in the passkey list.
   * @returns `true` once saved, `false` if the prompt was closed.
   */
  async onAdd(name: string): Promise<boolean> {
    const result = await authClient.passkey.addPasskey({ name });
    const error = result?.error;
    if (!error) return true;
    if (isCancelled(error)) return false;
    throw new Error(error.message ?? "Unable to add the passkey.");
  },

  /**
   * Renames a passkey.
   *
   * @param id - The passkey's id.
   * @param name - The new label. Must not be empty.
   */
  async onRename(id: string, name: string) {
    const { error } = await authClient.passkey.updatePasskey({ id, name });
    if (error)
      throw new Error(error.message ?? "Unable to rename the passkey.");
  },

  /**
   * Removes a passkey from the account. The copy on the device can no longer
   * be used to log in, though the device may keep showing it until the user
   * deletes it there.
   *
   * @param id - The passkey's id.
   */
  async onRemove(id: string) {
    const { error } = await authClient.passkey.deletePasskey({ id });
    if (error)
      throw new Error(error.message ?? "Unable to remove the passkey.");
  },
};

/**
 * The signed-in user's passkeys. The list refreshes by itself after a
 * passkey is added, renamed or removed, and after switching account.
 */
export function usePasskeys() {
  const { data: session } = authClient.useSession();
  const { data, isPending, error } = authClient.useListPasskeys();
  const userId = session?.user.id;
  // Right after switching account the cached list may still be the previous
  // account's until it refetches: never show passkeys of another user.
  const passkeys = ((data ?? []) as PasskeyItem[]).filter(
    (passkey) => passkey.userId === userId,
  );
  return {
    passkeys,
    isLoading: isPending,
    error: error ? (error.message ?? "Unable to load your passkeys.") : null,
  };
}
