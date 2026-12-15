import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/lib/env";
import { authRelations } from "./schema";

/** One connection pool shared by every query in the process. */
const pool = new Pool({
  connectionString: env.databaseUrl,
});

/** Drizzle client for the app's Postgres database, with the auth relations. */
export const db = drizzle({
  client: pool,
  // #if auth
  relations: authRelations,
  // #endif
});
