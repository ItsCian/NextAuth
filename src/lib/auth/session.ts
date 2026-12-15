import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth/server";

/** The current session, fetched once per request however often it is called. */
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

/**
 * The current session, or a redirect to `/login` when there is none.
 *
 * Call it from a page (inside `<Suspense>`), never from a layout: a layout
 * that redirects instead of rendering `{children}` drops every page below it,
 * and Next.js can then no longer validate those pages for instant navigation.
 *
 * `proxy.ts` only checks that a session cookie exists; this checks that the
 * session behind it is still valid.
 */
export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}
