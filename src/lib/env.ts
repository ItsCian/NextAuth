import "dotenv/config";

/**
 * Reads a variable that the app cannot run without.
 *
 * @throws If the variable is missing or empty.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing`);
  return value;
}

// #if auth
/**
 * Reads two variables that only make sense together, such as an OAuth client
 * id and secret.
 *
 * @returns Both values, or `null` when neither is set.
 * @throws If only one of the two is set.
 */
function optionalPair(first: string, second: string) {
  const a = process.env[first];
  const b = process.env[second];
  if (!a && !b) return null;
  if (!a || !b) throw new Error(`${first} and ${second} must be set together`);
  return [a, b] as const;
}
// #endif

/**
 * Every environment variable the app reads, validated once at startup.
 * Optional integrations are `null` when their variables are not set.
 */
export const env = {
  databaseUrl: required("DATABASE_URL"),
  // #if auth
  /**
   * Public URL of the app, such as `https://example.com`. It must match the
   * domain users actually visit: links in emails and passkeys use it.
   */
  authUrl: required("BETTER_AUTH_URL"),
  /** [clientId, clientSecret] */
  google: optionalPair("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"),
  // #if stripe
  /** [secretKey, webhookSecret] */
  stripe: optionalPair("STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"),
  // #endif
  // #endif
};
