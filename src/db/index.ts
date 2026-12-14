import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/lib/env";
import { authRelations } from "./schema";

const pool = new Pool({
  connectionString: env.databaseUrl,
});

export const db = drizzle({
  client: pool,
  relations: authRelations,
});
