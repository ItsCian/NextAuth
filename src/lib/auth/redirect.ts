/** Where users land after logging in when no other page was asked for. */
export const DEFAULT_REDIRECT = "/dashboard";

/** Name of the query parameter that carries the page to return to. */
export const REDIRECT_PARAM = "redirectTo";

/**
 * The page to go to after logging in, read from untrusted input (the URL).
 *
 * Only same-site paths are accepted. Anything else falls back to
 * {@link DEFAULT_REDIRECT}, so a crafted link such as
 * `/login?redirectTo=https://evil.com` can't send users to another site.
 *
 * @param value - The raw `redirectTo` query value.
 * @example safeRedirect("/accept-invitation/abc") // "/accept-invitation/abc"
 * @example safeRedirect("//evil.com") // "/dashboard"
 */
export function safeRedirect(value: string | null | undefined) {
  if (!value) return DEFAULT_REDIRECT;
  // A single leading slash: "//host" and "/\host" are other sites to a browser.
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\"))
    return DEFAULT_REDIRECT;
  try {
    // Resolving against a dummy origin catches anything that escapes it.
    const url = new URL(value, "http://local.invalid");
    if (url.origin !== "http://local.invalid") return DEFAULT_REDIRECT;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return DEFAULT_REDIRECT;
  }
}

/**
 * Adds a validated `redirectTo` to a path, so the next page can pass the
 * user on. Nothing is added for the default destination.
 *
 * @param path - The page to link to, such as `/signup`.
 * @param redirectTo - Where to go after that page, already validated.
 * @example withRedirect("/signup", "/accept-invitation/abc")
 *   // "/signup?redirectTo=%2Faccept-invitation%2Fabc"
 */
export function withRedirect(path: string, redirectTo: string) {
  if (redirectTo === DEFAULT_REDIRECT) return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${REDIRECT_PARAM}=${encodeURIComponent(redirectTo)}`;
}
