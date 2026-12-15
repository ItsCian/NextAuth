"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_REDIRECT,
  REDIRECT_PARAM,
  safeRedirect,
} from "@/lib/auth/redirect";

/** The query string can't change without a navigation, so there is nothing to subscribe to. */
const subscribe = () => () => {};

/** Reads and validates `redirectTo` from the current URL. */
function readTarget() {
  return safeRedirect(
    new URLSearchParams(window.location.search).get(REDIRECT_PARAM),
  );
}

/**
 * Where to send the user after logging in or signing up: the validated
 * `redirectTo` query parameter, or the dashboard.
 *
 * Reads the URL directly instead of `useSearchParams()`, which would need a
 * `<Suspense>` boundary and leave the auth forms out of the prerendered page.
 * The server renders {@link DEFAULT_REDIRECT}; the browser then reads the real value.
 */
export function useRedirectTarget() {
  return useSyncExternalStore(subscribe, readTarget, () => DEFAULT_REDIRECT);
}
