import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Optimistic gate for signed-in routes: sends visitors with no session
 * cookie to `/login` before any page renders.
 *
 * It only checks that the cookie exists, not that the session is valid, so
 * it is never the only guard: pages still call `requireSession()`.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

/** Runs the proxy only on the routes that need a session. */
export const config = {
  matcher: ["/dashboard/:path*"],
};
