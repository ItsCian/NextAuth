import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing`);
  return value;
}

/** Both values set -> returned. Neither set -> null. Only one set -> error. */
function optionalPair(first: string, second: string) {
  const a = process.env[first];
  const b = process.env[second];
  if (!a && !b) return null;
  if (!a || !b) throw new Error(`${first} and ${second} must be set together`);
  return [a, b] as const;
}

/**
 * Every environment variable the app reads, validated once at startup.
 * Optional integrations are `null` when their variables are not set.
 */
export const env = {
  databaseUrl: required("DATABASE_URL"),
  /** [clientId, clientSecret] */
  google: optionalPair("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"),
  /** [secretKey, webhookSecret] */
  stripe: optionalPair("STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"),
};
