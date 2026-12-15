"use client";

import { useEffect } from "react";
import { authClient, refreshAccountData } from "@/lib/auth/client";

/**
 * The last signed-in user seen in this browser tab. Module-level, like the
 * auth client's cache, so it survives the signed-in layout unmounting
 * (log out, then log in as someone else, without a page reload).
 */
let lastUserId: string | null = null;

/**
 * Refetches all account-scoped data whenever the signed-in user changes:
 * switching account, adding one, logging out and in as someone else, or a
 * change made in another tab.
 *
 * Keyed on the user id rather than on request paths, so no way of changing
 * account can be missed. Mount it once, high in the signed-in area.
 */
export function useAccountChange() {
  const { data: session } = authClient.useSession();
  const userId = session?.user.id ?? null;

  useEffect(() => {
    // Signed out or still loading: keep remembering who was here last.
    if (!userId) return;
    if (lastUserId && lastUserId !== userId) refreshAccountData();
    lastUserId = userId;
  }, [userId]);
}

/** Runs {@link useAccountChange}. Renders nothing. */
export function AccountChangeWatcher() {
  useAccountChange();
  return null;
}
