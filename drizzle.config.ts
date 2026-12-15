import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing");
}

/**
 * drizzle-kit settings for `db:generate` and `db:migrate`: reads the tables
 * in `src/db/schema/tables` and writes migrations to `drizzle/`.
 */
export default defineConfig({
  schema: "./src/db/schema/tables/*.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
});
