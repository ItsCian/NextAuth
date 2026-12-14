import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "@/lib/auth/server";

/** The current session, fetched once per request however often it is called. */
export const getSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);
